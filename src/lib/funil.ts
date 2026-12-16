export const ETAPAS = [
  { id: "novo", nome: "Novo contato" },
  { id: "qualificado", nome: "Qualificado" },
  { id: "diagnostico_revisao", nome: "Diagnóstico em revisão" },
  { id: "diagnostico_enviado", nome: "Diagnóstico enviado" },
  { id: "proposta_enviada", nome: "Proposta enviada" },
  { id: "cliente", nome: "Cliente" },
  { id: "perdido", nome: "Perdido" },
] as const;

export type Etapa = (typeof ETAPAS)[number]["id"];

export const ORIGENS = [
  { id: "whatsapp", nome: "WhatsApp" },
  { id: "instagram", nome: "Instagram" },
  { id: "site", nome: "Site" },
  { id: "anuncio", nome: "Anúncio" },
  { id: "indicacao", nome: "Indicação" },
  { id: "outro", nome: "Outro" },
] as const;

export type Origem = (typeof ORIGENS)[number]["id"];

export function nomeEtapa(id: string) {
  return ETAPAS.find((e) => e.id === id)?.nome ?? id;
}

export function nomeOrigem(id: string) {
  return ORIGENS.find((o) => o.id === id)?.nome ?? id;
}

export function ehEtapa(valor: string): valor is Etapa {
  return ETAPAS.some((e) => e.id === valor);
}

export type Lead = {
  id: string;
  nome: string;
  empresa: string | null;
  segmento: string | null;
  cidade: string | null;
  telefone: string | null;
  email?: string | null;
  instagram: string | null;
  site: string | null;
  origem: Origem;
  etapa: Etapa;
  motivo_perda: string | null;
  observacoes: string | null;
  criado_em: string;
  atualizado_em: string;
};
