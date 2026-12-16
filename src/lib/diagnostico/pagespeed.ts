// Roda o Google PageSpeed Insights (Lighthouse nos servidores do Google)
// e devolve só o que o relatório precisa: notas, métricas e o que falhou.

const CATEGORIAS = ["performance", "accessibility", "best-practices", "seo"] as const;
type Categoria = (typeof CATEGORIAS)[number];

export const NOME_CATEGORIA: Record<Categoria, string> = {
  performance: "Velocidade",
  accessibility: "Acessibilidade",
  "best-practices": "Boas práticas",
  seo: "SEO",
};

const METRICAS = {
  "largest-contentful-paint": "Maior conteúdo visível (LCP)",
  "first-contentful-paint": "Primeiro conteúdo visível (FCP)",
  "total-blocking-time": "Tempo de bloqueio (TBT)",
  "cumulative-layout-shift": "Estabilidade do layout (CLS)",
  "speed-index": "Índice de velocidade",
} as const;

export type Dispositivo = "mobile" | "desktop";

export type Notas = Record<Dispositivo, Record<Categoria, number | null>>;

export type Metrica = { id: string; nome: string; valor: string; nota: number | null };

export type Achado = {
  id: string;
  categoria: Categoria;
  titulo: string;
  descricao: string;
  valor: string | null;
  nota: number;
  dispositivos: Dispositivo[];
};

export type ResultadoPageSpeed = {
  site: string;
  notas: Notas;
  metricas: Record<Dispositivo, Metrica[]>;
  achados: Achado[];
};

type Auditoria = {
  id: string;
  title: string;
  description: string;
  score: number | null;
  scoreDisplayMode: string;
  displayValue?: string;
};

type RespostaPsi = {
  lighthouseResult: {
    categories: Record<string, { score: number | null; auditRefs: { id: string }[] }>;
    audits: Record<string, Auditoria>;
  };
};

export function normalizarSite(entrada: string): string {
  const texto = entrada.trim();
  const comProtocolo = /^https?:\/\//i.test(texto) ? texto : `https://${texto}`;
  const url = new URL(comProtocolo); // lança erro se o endereço for inválido
  return url.toString();
}

async function rodar(site: string, dispositivo: Dispositivo): Promise<RespostaPsi> {
  const params = new URLSearchParams({ url: site, strategy: dispositivo, locale: "pt_BR" });
  CATEGORIAS.forEach((c) => params.append("category", c));
  if (process.env.PAGESPEED_API_KEY) params.set("key", process.env.PAGESPEED_API_KEY);

  const resposta = await fetch(
    `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`,
    { cache: "no-store", signal: AbortSignal.timeout(90_000) },
  );
  if (!resposta.ok) {
    const corpo = await resposta.text();
    throw new Error(`PageSpeed respondeu ${resposta.status} (${dispositivo}): ${corpo.slice(0, 300)}`);
  }
  return (await resposta.json()) as RespostaPsi;
}

function limparDescricao(texto: string) {
  // Remove os links em markdown "[Saiba mais](...)" que o Lighthouse coloca no fim.
  return texto.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
}

export async function rodarPageSpeed(siteEntrada: string): Promise<ResultadoPageSpeed> {
  const site = normalizarSite(siteEntrada);
  const [mobile, desktop] = await Promise.all([rodar(site, "mobile"), rodar(site, "desktop")]);
  const porDispositivo: Record<Dispositivo, RespostaPsi> = { mobile, desktop };

  const notas = {} as Notas;
  const metricas = {} as Record<Dispositivo, Metrica[]>;
  const achados = new Map<string, Achado>();

  for (const dispositivo of ["mobile", "desktop"] as const) {
    const { categories, audits } = porDispositivo[dispositivo].lighthouseResult;

    notas[dispositivo] = Object.fromEntries(
      CATEGORIAS.map((c) => {
        const score = categories[c]?.score;
        return [c, score == null ? null : Math.round(score * 100)];
      }),
    ) as Record<Categoria, number | null>;

    metricas[dispositivo] = Object.entries(METRICAS).flatMap(([id, nome]) => {
      const a = audits[id];
      return a ? [{ id, nome, valor: a.displayValue ?? "", nota: a.score }] : [];
    });

    for (const categoria of CATEGORIAS) {
      for (const ref of categories[categoria]?.auditRefs ?? []) {
        const a = audits[ref.id];
        if (!a || a.score === null || a.score >= 0.9) continue;
        if (["informative", "manual", "notApplicable"].includes(a.scoreDisplayMode)) continue;
        if (ref.id in METRICAS) continue; // métricas já aparecem separadas

        const existente = achados.get(a.id);
        if (existente) {
          if (!existente.dispositivos.includes(dispositivo)) existente.dispositivos.push(dispositivo);
          existente.nota = Math.min(existente.nota, a.score);
        } else {
          achados.set(a.id, {
            id: a.id,
            categoria,
            titulo: a.title,
            descricao: limparDescricao(a.description),
            valor: a.displayValue ?? null,
            nota: a.score,
            dispositivos: [dispositivo],
          });
        }
      }
    }
  }

  return {
    site,
    notas,
    metricas,
    achados: [...achados.values()].sort((x, y) => x.nota - y.nota),
  };
}
