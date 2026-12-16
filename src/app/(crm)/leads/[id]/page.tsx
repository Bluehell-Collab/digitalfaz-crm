import Link from "next/link";
import { notFound } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ETAPAS, nomeEtapa, nomeOrigem, type Lead } from "@/lib/funil";
import { BotaoEnviar } from "@/components/botao-enviar";
import { adicionarNota, atualizarSite, moverLeadForm, rodarDiagnostico } from "../../actions";

export const dynamic = "force-dynamic";
// O diagnóstico roda o Google duas vezes (celular e computador) e depois o Claude.
export const maxDuration = 180;

const STATUS_DIAG: Record<string, string> = {
  rodando: "Rodando",
  em_revisao: "Em revisão",
  aprovado: "Aprovado",
  enviado: "Enviado",
  erro: "Erro",
};

export default async function PaginaLead({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await criarClienteServidor();
  const [{ data: lead }, { data: eventos }, { data: diagnosticos }] = await Promise.all([
    supabase.from("leads").select("*").eq("id", id).single(),
    supabase.from("lead_eventos").select("*").eq("lead_id", id).order("criado_em", { ascending: false }),
    supabase.from("diagnosticos").select("id, site, status, criado_em").eq("lead_id", id).order("criado_em", { ascending: false }),
  ]);
  if (!lead) notFound();
  const l = lead as Lead;

  const dados: [string, string | null][] = [
    ["Empresa", l.empresa],
    ["Segmento", l.segmento],
    ["Cidade", l.cidade],
    ["Telefone", l.telefone],
    ["E-mail", l.email ?? null],
    ["Instagram", l.instagram],
    ["Origem", nomeOrigem(l.origem)],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div>
          <Link href="/funil" className="text-sm text-neutral-500 hover:text-neutral-900">
            ← Funil
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">{l.empresa ?? l.nome}</h1>
          <p className="text-sm text-neutral-500">
            {nomeEtapa(l.etapa)}
            {l.etapa === "perdido" && l.motivo_perda ? ` · ${l.motivo_perda}` : ""}
          </p>
        </div>

        <section className="cartao space-y-4">
          <h2 className="font-semibold">Diagnóstico de site</h2>
          <form action={atualizarSite.bind(null, l.id)} className="flex gap-2">
            <input name="site" defaultValue={l.site ?? ""} placeholder="www.site-do-cliente.com.br" className="campo mt-0" />
            <button className="botao-secundario">Salvar</button>
          </form>
          {l.site && (
            <form action={rodarDiagnostico.bind(null, l.id)}>
              <BotaoEnviar pendente="Analisando o site (pode levar até 2 minutos)…">Rodar diagnóstico</BotaoEnviar>
            </form>
          )}
          {(diagnosticos ?? []).length > 0 && (
            <ul className="divide-y text-sm">
              {diagnosticos!.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2">
                  <Link href={`/diagnosticos/${d.id}`} className="underline">
                    {d.site}
                  </Link>
                  <span className="text-neutral-500">
                    {STATUS_DIAG[d.status] ?? d.status} · {new Date(d.criado_em).toLocaleDateString("pt-BR")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="cartao space-y-4">
          <h2 className="font-semibold">Histórico</h2>
          <form action={adicionarNota.bind(null, l.id)} className="flex gap-2">
            <input name="nota" placeholder="Adicionar uma nota…" className="campo mt-0" />
            <button className="botao-secundario">Anotar</button>
          </form>
          <ul className="space-y-3 text-sm">
            {(eventos ?? []).map((e) => (
              <li key={e.id} className="border-l-2 border-neutral-200 pl-3">
                <p>{e.descricao}</p>
                <p className="text-xs text-neutral-400">{new Date(e.criado_em).toLocaleString("pt-BR")}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="cartao space-y-3">
          <h2 className="font-semibold">Etapa</h2>
          <form action={moverLeadForm.bind(null, l.id)} className="space-y-2">
            <select name="etapa" defaultValue={l.etapa} className="campo">
              {ETAPAS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
            <input name="motivo_perda" placeholder="Motivo, se perdido" className="campo" />
            <button className="botao-secundario w-full">Mudar etapa</button>
          </form>
        </section>
        <section className="cartao">
          <h2 className="mb-3 font-semibold">Dados</h2>
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-neutral-500">Contato</dt>
              <dd>{l.nome}</dd>
            </div>
            {dados
              .filter(([, v]) => v)
              .map(([rotulo, valor]) => (
                <div key={rotulo}>
                  <dt className="text-neutral-500">{rotulo}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            {l.observacoes && (
              <div>
                <dt className="text-neutral-500">Observações</dt>
                <dd className="whitespace-pre-line">{l.observacoes}</dd>
              </div>
            )}
          </dl>
        </section>
      </aside>
    </div>
  );
}
