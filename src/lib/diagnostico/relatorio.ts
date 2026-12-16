// Transforma o resultado do PageSpeed num relatório para o cliente,
// em português simples, com pontos fracos e a solução da DigitalFaz.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import type { ResultadoPageSpeed } from "./pagespeed";

export const RelatorioSchema = z.object({
  resumo: z
    .string()
    .describe("2 a 3 frases para o dono do negócio: como o site está e o que mais pesa contra ele."),
  pontos_fracos: z
    .array(
      z.object({
        titulo: z.string().describe("O problema em linguagem simples, sem jargão técnico."),
        impacto: z.string().describe("O que isso custa ao negócio: clientes perdidos, menos visitas, menos contatos."),
        solucao: z.string().describe("O que a DigitalFaz faria para resolver."),
        prioridade: z.enum(["alta", "media", "baixa"]),
      }),
    )
    .describe("De 3 a 6 itens, do mais grave para o menos grave."),
  pontos_fortes: z.array(z.string()).describe("Até 3 coisas que o site já faz bem."),
  proximo_passo: z.string().describe("Uma frase convidando para conversar sobre a proposta."),
});

export type Relatorio = z.infer<typeof RelatorioSchema>;

const SISTEMA = `Você escreve o diagnóstico gratuito de site da DigitalFaz, uma agência de marketing digital de Joinville/SC que atende pequenas e médias empresas.

Quem lê é o dono do negócio, não um programador. Escreva em português do Brasil, frases curtas, sem siglas técnicas sem explicação. Seja honesto: não exagere problemas nem invente números que não estão nos dados.

As soluções devem caber no que a DigitalFaz entrega: site novo ou otimizado (feito no Framer, com SEO técnico desde o primeiro dia), SEO, Google Ads, Meta Ads, gestão de redes sociais, marketplaces e chatbot no WhatsApp.

Este relatório é um rascunho que a equipe revisa antes de enviar.`;

export async function escreverRelatorio(dados: ResultadoPageSpeed): Promise<Relatorio> {
  const client = new Anthropic();

  const resposta = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(RelatorioSchema) },
    system: SISTEMA,
    messages: [
      {
        role: "user",
        content: `Resultado do Google PageSpeed Insights para ${dados.site}:\n\n${JSON.stringify(
          { notas: dados.notas, metricas: dados.metricas, achados: dados.achados.slice(0, 25) },
          null,
          2,
        )}`,
      },
    ],
  });

  if (resposta.stop_reason === "refusal") {
    throw new Error("O Claude recusou escrever este relatório.");
  }
  if (!resposta.parsed_output) {
    throw new Error(`Relatório sem formato válido (stop_reason: ${resposta.stop_reason}).`);
  }
  return resposta.parsed_output;
}
