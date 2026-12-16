"use client";

import Link from "next/link";
import { useOptimistic, useTransition, useState } from "react";
import { ETAPAS, nomeOrigem, type Etapa, type Lead } from "@/lib/funil";
import { moverLead } from "@/app/(crm)/actions";

export function QuadroFunil({ leads }: { leads: Lead[] }) {
  const [lista, mover] = useOptimistic(leads, (atual, { id, etapa }: { id: string; etapa: Etapa }) =>
    atual.map((l) => (l.id === id ? { ...l, etapa } : l)),
  );
  const [, iniciar] = useTransition();
  const [sobre, setSobre] = useState<Etapa | null>(null);

  function soltar(etapa: Etapa, id: string) {
    setSobre(null);
    const lead = lista.find((l) => l.id === id);
    if (!lead || lead.etapa === etapa) return;
    let motivo: string | undefined;
    if (etapa === "perdido") {
      motivo = window.prompt("Por que este lead foi perdido?") ?? undefined;
    }
    iniciar(async () => {
      mover({ id, etapa });
      await moverLead(id, etapa, motivo);
    });
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {ETAPAS.map((etapa) => {
        const cartoes = lista.filter((l) => l.etapa === etapa.id);
        return (
          <section
            key={etapa.id}
            onDragOver={(e) => {
              e.preventDefault();
              setSobre(etapa.id);
            }}
            onDragLeave={() => setSobre(null)}
            onDrop={(e) => soltar(etapa.id, e.dataTransfer.getData("text/plain"))}
            className={`flex w-64 shrink-0 flex-col rounded-xl border p-3 ${
              sobre === etapa.id ? "border-neutral-900 bg-neutral-100" : "border-neutral-200 bg-neutral-50"
            }`}
          >
            <h2 className="mb-3 flex items-center justify-between text-sm font-semibold">
              {etapa.nome}
              <span className="rounded-full bg-white px-2 text-xs text-neutral-500">{cartoes.length}</span>
            </h2>
            <div className="flex min-h-24 flex-col gap-2">
              {cartoes.map((lead) => (
                <Link
                  key={lead.id}
                  href={`/leads/${lead.id}`}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", lead.id)}
                  className="rounded-lg border border-neutral-200 bg-white p-3 text-sm shadow-sm hover:border-neutral-400"
                >
                  <p className="font-medium">{lead.empresa ?? lead.nome}</p>
                  {lead.empresa && <p className="text-neutral-500">{lead.nome}</p>}
                  <p className="mt-1 text-xs text-neutral-400">
                    {nomeOrigem(lead.origem)}
                    {lead.segmento ? ` · ${lead.segmento}` : ""}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
