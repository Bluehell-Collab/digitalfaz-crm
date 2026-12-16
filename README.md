# CRM DigitalFaz

CRM interno da DigitalFaz. A primeira versão cobre a entrada de vendas:

- **Funil de leads** em quadro, com as etapas Novo contato, Qualificado, Diagnóstico em revisão, Diagnóstico enviado, Proposta enviada, Cliente e Perdido. Arraste um cartão para mudar a etapa.
- **Ficha do lead** com dados, histórico de eventos e notas.
- **Diagnóstico de site**: roda o Google PageSpeed Insights (celular e computador), o Claude escreve o relatório para o cliente (resumo, pontos a melhorar com impacto e solução, pontos fortes), a equipe revisa, aprova e baixa em PDF.

Próximos módulos: caixa de conversas WhatsApp e Instagram, chatbot, propostas, marcas e kit de marca, produção de conteúdo, aprovação do cliente e relatórios.

## Tecnologia

Next.js (App Router) · Supabase (banco, login e segurança por linha) · API do Claude · Google PageSpeed Insights. Hospedagem sugerida: Vercel.

## Como colocar no ar

1. **Supabase:** crie um projeto em supabase.com. No SQL Editor, rode `supabase/migrations/0001_init.sql` e depois `0002_permissoes.sql`. Em Authentication → Users, crie o login de cada pessoa da equipe (Add user → Create new user, com "Auto Confirm User" marcado).
2. **Chaves:** copie `.env.example` para `.env.local` e preencha:
   - `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`: em Project Settings > API do Supabase.
   - `ANTHROPIC_API_KEY`: em platform.claude.com > API Keys.
   - `PAGESPEED_API_KEY`: no Google Cloud, ative a "PageSpeed Insights API" e crie uma chave de API (gratuita).
3. **Rodar local:** `npm install` e `npm run dev`, depois abra http://localhost:3000.
4. **Vercel:** importe o repositório, cadastre as mesmas variáveis de ambiente e publique. O diagnóstico pode levar até 2 minutos; o plano gratuito da Vercel limita funções a 60 segundos, então o plano Pro é recomendado para usar o diagnóstico em produção.

## Estrutura

- `supabase/migrations/` banco de dados e regras de acesso
- `src/lib/diagnostico/pagespeed.ts` chamada ao Google e extração das notas e problemas
- `src/lib/diagnostico/relatorio.ts` texto do relatório escrito pelo Claude
- `src/app/(crm)/actions.ts` ações do CRM (criar lead, mover etapa, rodar e revisar diagnóstico)
- `src/app/(crm)/funil`, `leads`, `diagnosticos` telas
