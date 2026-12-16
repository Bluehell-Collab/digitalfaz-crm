// Converte os campos do formulário do site em um lead.
// Reconhece o campo pelo nome (português ou inglês, com ou sem acento).
// O que não reconhecer vai para as observações do lead.

// Ordem importa: "Nome da empresa" é empresa, não nome; "E-mail" antes de "site".
const REGRAS: [string, string[]][] = [
  ["email", ["email", "mail"]],
  ["instagram", ["instagram", "insta"]],
  ["telefone", ["whats", "telefone", "celular", "phone", "fone", "zap"]],
  ["site", ["site", "url", "dominio", "link"]],
  ["empresa", ["empresa", "company", "negocio", "marca", "loja"]],
  ["cidade", ["cidade", "city"]],
  ["segmento", ["segmento", "ramo", "nicho", "setor"]],
  ["nome", ["nome", "name"]],
];

function chave(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function campoDe(rotulo: string) {
  const k = chave(rotulo);
  return REGRAS.find(([, palavras]) => palavras.some((p) => k.includes(p)))?.[0];
}

// "suaempresa.com.br" vira "https://suaempresa.com.br". Se não parecer
// um endereço, guarda o texto como veio para a equipe conferir.
function completarSite(site: string | undefined | null) {
  if (!site) return null;
  const texto = site.trim().replace(/\s+/g, "");
  const comProtocolo = /^https?:\/\//i.test(texto) ? texto : `https://${texto}`;
  try {
    const url = new URL(comProtocolo);
    return url.hostname.includes(".") ? url.toString() : site.trim();
  } catch {
    return site.trim();
  }
}

export type LeadDoSite = {
  nome: string;
  empresa: string | null;
  telefone: string | null;
  email: string | null;
  site: string | null;
  cidade: string | null;
  segmento: string | null;
  instagram: string | null;
  observacoes: string | null;
};

export function lerFormulario(dados: Record<string, unknown>): LeadDoSite {
  const lead: Record<string, string | null> = {};
  const extras: string[] = [];
  for (const [rotulo, valorBruto] of Object.entries(dados)) {
    const valor = String(valorBruto ?? "").trim().slice(0, 2000);
    if (!valor) continue;
    const campo = campoDe(rotulo);
    if (campo && !lead[campo]) lead[campo] = valor.slice(0, 300);
    else extras.push(`${rotulo}: ${valor}`);
  }
  const nome = lead.nome ?? lead.empresa ?? lead.email ?? lead.telefone ?? "Contato do site";
  return {
    nome,
    empresa: lead.empresa ?? null,
    telefone: lead.telefone ?? null,
    email: lead.email ?? null,
    site: completarSite(lead.site),
    cidade: lead.cidade ?? null,
    segmento: lead.segmento ?? null,
    instagram: lead.instagram ?? null,
    observacoes: extras.length ? extras.join("\n") : null,
  };
}
