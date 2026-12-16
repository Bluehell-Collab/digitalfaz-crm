"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ehEtapa, nomeEtapa, ORIGENS, type Origem } from "@/lib/funil";
import { normalizarSite, rodarPageSpeed } from "@/lib/diagnostico/pagespeed";
import { escreverRelatorio } from "@/lib/diagnostico/relatorio";

function texto(form: FormData, campo: string) {
  const valor = String(form.get(campo) ?? "").trim();
  return valor === "" ? null : valor;
}

async function registrarEvento(leadId: string, tipo: string, descricao: string) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  await supabase.from("lead_eventos").insert({ lead_id: leadId, tipo, descricao, autor: user?.id ?? null });
}

export async function criarLead(form: FormData) {
  const nome = texto(form, "nome");
  if (!nome) throw new Error("O nome é obrigatório.");

  const origemInformada = texto(form, "origem") ?? "outro";
  const origem: Origem = ORIGENS.some((o) => o.id === origemInformada) ? (origemInformada as Origem) : "outro";

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("leads")
    .insert({
      nome,
      empresa: texto(form, "empresa"),
      segmento: texto(form, "segmento"),
      cidade: texto(form, "cidade"),
      telefone: texto(form, "telefone"),
      instagram: texto(form, "instagram"),
      site: texto(form, "site"),
      origem,
      observacoes: texto(form, "observacoes"),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  await registrarEvento(data.id, "etapa", "Lead criado manualmente.");
  revalidatePath("/funil");
  redirect(`/leads/${data.id}`);
}

export async function moverLead(leadId: string, etapa: string, motivoPerda?: string) {
  if (!ehEtapa(etapa)) throw new Error("Etapa inválida.");
  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("leads")
    .update({ etapa, ...(etapa === "perdido" ? { motivo_perda: motivoPerda ?? null } : {}) })
    .eq("id", leadId);
  if (error) throw new Error(error.message);

  await registrarEvento(
    leadId,
    "etapa",
    `Movido para "${nomeEtapa(etapa)}"${etapa === "perdido" && motivoPerda ? `: ${motivoPerda}` : ""}.`,
  );
  revalidatePath("/funil");
  revalidatePath(`/leads/${leadId}`);
}

export async function moverLeadForm(leadId: string, form: FormData) {
  await moverLead(leadId, String(form.get("etapa")), texto(form, "motivo_perda") ?? undefined);
}

export async function adicionarNota(leadId: string, form: FormData) {
  const nota = texto(form, "nota");
  if (!nota) return;
  await registrarEvento(leadId, "nota", nota);
  revalidatePath(`/leads/${leadId}`);
}

export async function atualizarSite(leadId: string, form: FormData) {
  const site = texto(form, "site");
  const supabase = await criarClienteServidor();
  await supabase.from("leads").update({ site }).eq("id", leadId);
  revalidatePath(`/leads/${leadId}`);
}

export async function rodarDiagnostico(leadId: string) {
  const supabase = await criarClienteServidor();
  const { data: lead, error } = await supabase.from("leads").select("id, site, etapa").eq("id", leadId).single();
  if (error || !lead) throw new Error("Lead não encontrado.");
  if (!lead.site) throw new Error("Cadastre o site do lead antes de rodar o diagnóstico.");

  const site = normalizarSite(lead.site);
  const { data: diag, error: erroInsercao } = await supabase
    .from("diagnosticos")
    .insert({ lead_id: leadId, site, status: "rodando" })
    .select("id")
    .single();
  if (erroInsercao) throw new Error(erroInsercao.message);

  try {
    const resultado = await rodarPageSpeed(site);
    const relatorio = await escreverRelatorio(resultado);
    await supabase
      .from("diagnosticos")
      .update({
        status: "em_revisao",
        notas: { notas: resultado.notas, metricas: resultado.metricas },
        achados: resultado.achados,
        relatorio,
      })
      .eq("id", diag.id);

    // Só avança o funil se o lead ainda estiver antes do diagnóstico.
    if (lead.etapa === "novo" || lead.etapa === "qualificado") {
      await supabase.from("leads").update({ etapa: "diagnostico_revisao" }).eq("id", leadId);
    }
    await registrarEvento(leadId, "diagnostico", `Diagnóstico de ${site} gerado e aguardando revisão.`);
  } catch (e) {
    const mensagem = e instanceof Error ? e.message : String(e);
    await supabase.from("diagnosticos").update({ status: "erro", erro: mensagem }).eq("id", diag.id);
    await registrarEvento(leadId, "diagnostico", `Falha no diagnóstico de ${site}: ${mensagem}`);
  }

  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/funil");
  redirect(`/diagnosticos/${diag.id}`);
}

export async function salvarRevisao(diagId: string, form: FormData) {
  const supabase = await criarClienteServidor();
  const { data: diag } = await supabase.from("diagnosticos").select("relatorio").eq("id", diagId).single();
  if (!diag?.relatorio) throw new Error("Diagnóstico sem relatório.");

  const relatorio = {
    ...diag.relatorio,
    resumo: texto(form, "resumo") ?? diag.relatorio.resumo,
    proximo_passo: texto(form, "proximo_passo") ?? diag.relatorio.proximo_passo,
  };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  await supabase.from("diagnosticos").update({ relatorio, status: "aprovado", revisado_por: user?.id }).eq("id", diagId);
  revalidatePath(`/diagnosticos/${diagId}`);
}

export async function marcarEnviado(diagId: string) {
  const supabase = await criarClienteServidor();
  const { data: diag } = await supabase.from("diagnosticos").select("lead_id").eq("id", diagId).single();
  if (!diag) throw new Error("Diagnóstico não encontrado.");
  await supabase.from("diagnosticos").update({ status: "enviado" }).eq("id", diagId);
  await moverLead(diag.lead_id, "diagnostico_enviado");
  revalidatePath(`/diagnosticos/${diagId}`);
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}
