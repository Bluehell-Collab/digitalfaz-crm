import Link from "next/link";
import { notFound } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { NOME_CATEGORIA, type Achado, type Dispositivo, type Metrica, type Notas } from "@/lib/diagnostico/pagespeed";
import type { Relatorio } from "@/lib/diagnostico/relatorio";
import { BotaoEnviar } from "@/components/botao-enviar";
import { BotaoImprimir } from "@/components/botao-imprimir";
import { marcarEnviado, salvarRevisao } from "../../actions";

export const dynamic = "force-dynamic";

const COR_PRIORIDADE = { alta: "bg-red-100 text-red-800", media: "bg-amber-100 text-amber-800", baixa: "bg-neutral-100 text-neutral-700" };
const NOME_PRIORIDADE = { alta: "Prioridade alta", media: "Prioridade média", baixa: "Prioridade baixa" };
const NOME_DISPOSITIVO: Record<Dispositivo, string> = { mobile: "Celular", desktop: "Computador" };

function corNota(n: number | null) {
  if (n === null) return "text-neutral-400";
  if (n >= 90) return "text-green-700";
  if (n >= 50) return "text-amber-700";
  return "text-red-700";
}

export default async function PaginaDiagnostico({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await criarClienteServidor();
  const { data: d } = await supabase.from("diagnosticos").select("*, leads(id, nome, empresa)").eq("id", id).single();
  if (!d) notFound();

  const lead = d.leads as { id: string; nome: string; empresa: string | null };
  const relatorio = d.relatorio as Relatorio | null;
  const notas = (d.notas as { notas: Notas; metricas: Record<Dispositivo, Metrica[]> } | null) ?? null;
  const achados = (d.achados as Achado[] | null) ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="nao-imprimir flex items-center justify-between">
        <Link href={`/leads/${lead.id}`} className="text-sm text-neutral-500 hover:text-neutral-900">
          ← {lead.empresa ?? lead.nome}
        </Link>
        {relatorio && <BotaoImprimir />}
      </div>

      <header>
        <p className="text-sm text-neutral-500">Diagnóstico gratuito · DigitalFaz</p>
        <h1 className="text-2xl font-semibold">{lead.empresa ?? lead.nome}</h1>
        <p className="text-sm text-neutral-500">
          {d.site} · {new Date(d.criado_em).toLocaleDateString("pt-BR")}
        </p>
      </header>

      {d.status === "erro" && (
        <div className="cartao border-red-200 bg-red-50 text-sm text-red-800">
          <p className="font-medium">O diagnóstico falhou.</p>
          <p className="mt-1 break-words">{d.erro}</p>
        </div>
      )}

      {notas && (
        <section className="cartao">
          <h2 className="mb-4 font-semibold">Notas do Google (0 a 100)</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neutral-500">
                <th className="pb-2 font-normal"></th>
                {(["mobile", "desktop"] as const).map((disp) => (
                  <th key={disp} className="pb-2 font-normal">
                    {NOME_DISPOSITIVO[disp]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(NOME_CATEGORIA) as (keyof typeof NOME_CATEGORIA)[]).map((cat) => (
                <tr key={cat} className="border-t">
                  <td className="py-2">{NOME_CATEGORIA[cat]}</td>
                  {(["mobile", "desktop"] as const).map((disp) => (
                    <td key={disp} className={`py-2 text-lg font-semibold ${corNota(notas.notas[disp][cat])}`}>
                      {notas.notas[disp][cat] ?? "–"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {relatorio && (
        <>
          <section className="cartao space-y-2">
            <h2 className="font-semibold">Resumo</h2>
            <p className="whitespace-pre-line">{relatorio.resumo}</p>
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold">Pontos a melhorar</h2>
            {relatorio.pontos_fracos.map((p, i) => (
              <article key={i} className="cartao space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-medium">{p.titulo}</h3>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${COR_PRIORIDADE[p.prioridade]}`}>
                    {NOME_PRIORIDADE[p.prioridade]}
                  </span>
                </div>
                <p className="text-sm">
                  <span className="text-neutral-500">Impacto: </span>
                  {p.impacto}
                </p>
                <p className="text-sm">
                  <span className="text-neutral-500">Como resolvemos: </span>
                  {p.solucao}
                </p>
              </article>
            ))}
          </section>

          {relatorio.pontos_fortes.length > 0 && (
            <section className="cartao space-y-2">
              <h2 className="font-semibold">O que já está bom</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {relatorio.pontos_fortes.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="cartao">
            <p>{relatorio.proximo_passo}</p>
          </section>

          <section className="cartao nao-imprimir space-y-4 border-neutral-900">
            <h2 className="font-semibold">Revisão da equipe</h2>
            <p className="text-sm text-neutral-500">
              Status: {d.status === "em_revisao" ? "aguardando revisão" : d.status === "aprovado" ? "aprovado" : d.status === "enviado" ? "enviado ao cliente" : d.status}
            </p>
            <form action={salvarRevisao.bind(null, d.id)} className="space-y-3">
              <label className="block text-sm">
                Resumo
                <textarea name="resumo" rows={4} defaultValue={relatorio.resumo} className="campo" />
              </label>
              <label className="block text-sm">
                Próximo passo
                <textarea name="proximo_passo" rows={2} defaultValue={relatorio.proximo_passo} className="campo" />
              </label>
              <BotaoEnviar pendente="Salvando…" className="botao-secundario">
                Salvar e aprovar
              </BotaoEnviar>
            </form>
            {d.status !== "enviado" && (
              <form action={marcarEnviado.bind(null, d.id)}>
                <BotaoEnviar pendente="Registrando…">Marcar como enviado ao cliente</BotaoEnviar>
              </form>
            )}
          </section>
        </>
      )}

      {achados.length > 0 && (
        <details className="cartao nao-imprimir text-sm">
          <summary className="cursor-pointer font-semibold">Detalhes técnicos ({achados.length} itens do Google)</summary>
          <ul className="mt-3 space-y-2">
            {achados.map((a) => (
              <li key={a.id}>
                <span className="font-medium">{a.titulo}</span>
                {a.valor ? ` (${a.valor})` : ""}
                <span className="text-neutral-500">
                  {" "}
                  · {NOME_CATEGORIA[a.categoria]} · {a.dispositivos.map((x) => NOME_DISPOSITIVO[x]).join(" e ")}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
