import { createHmac, timingSafeEqual } from "node:crypto";
import { criarClienteServico } from "@/lib/supabase/servico";
import { lerFormulario } from "@/lib/leads-site";

// Recebe o formulário "Pedir diagnóstico" do site (Framer → Send To → Webhook)
// e cria o lead no funil. Docs: framer.com/help/articles/framer-form-webhook-setup

function assinaturaValida(corpo: string, idSubmissao: string, assinatura: string, segredo: string) {
  const esperada =
    "sha256=" + createHmac("sha256", segredo).update(corpo).update(idSubmissao).digest("hex");
  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const segredo = (process.env.FRAMER_WEBHOOK_SECRET ?? "").trim();
  if (!segredo) return new Response("Webhook não configurado.", { status: 500 });

  const corpo = await request.text();
  const idSubmissao = request.headers.get("framer-webhook-submission-id") ?? "";
  const assinatura = request.headers.get("framer-signature") ?? "";
  if (!idSubmissao || !assinaturaValida(corpo, idSubmissao, assinatura, segredo)) {
    return new Response("Assinatura inválida.", { status: 401 });
  }

  let dados: Record<string, unknown>;
  try {
    dados = JSON.parse(corpo);
  } catch {
    return new Response("Corpo inválido.", { status: 400 });
  }

  const lead = lerFormulario(dados);
  const supabase = criarClienteServico();

  const { data, error } = await supabase
    .from("leads")
    .insert({ ...lead, origem: "site", submissao_externa: idSubmissao })
    .select("id")
    .single();

  if (error) {
    // Reenvio do Framer para uma submissão que já virou lead: tudo certo.
    if (error.code === "23505") return new Response("Já recebido.", { status: 200 });
    console.error("Webhook Framer: falha ao criar lead", error);
    return new Response("Erro ao salvar.", { status: 500 });
  }

  await supabase.from("lead_eventos").insert({
    lead_id: data.id,
    tipo: "etapa",
    descricao: lead.site
      ? `Pediu diagnóstico pelo site para ${lead.site}.`
      : "Entrou pelo formulário do site.",
  });

  return new Response("ok", { status: 200 });
}
