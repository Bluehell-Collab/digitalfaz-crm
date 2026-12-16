import Link from "next/link";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ETAPAS, type Lead } from "@/lib/funil";
import { QuadroFunil } from "@/components/quadro-funil";

export const dynamic = "force-dynamic";

export default async function Funil() {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("atualizado_em", { ascending: false });
  // Sem isto, um erro de permissão aparece como funil vazio.
  if (error) throw new Error(`Não foi possível carregar os leads: ${error.message}`);
  const leads = (data ?? []) as Lead[];

  const porEtapa = Object.fromEntries(ETAPAS.map((e) => [e.id, leads.filter((l) => l.etapa === e.id).length]));
  const ativos = leads.filter((l) => l.etapa !== "perdido" && l.etapa !== "cliente").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Funil de vendas</h1>
          <p className="text-sm text-neutral-500">
            {ativos} leads em andamento · {porEtapa.cliente} clientes · arraste um cartão para mudar a etapa
          </p>
        </div>
        <Link href="/leads/novo" className="botao">
          Novo lead
        </Link>
      </div>
      <QuadroFunil leads={leads} />
    </div>
  );
}
