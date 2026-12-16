-- Leads que chegam pelo formulário do site (Framer).
alter table public.leads add column if not exists email text;
-- Id da submissão do Framer: evita lead duplicado quando o Framer reenvia.
alter table public.leads add column if not exists submissao_externa text unique;

-- O webhook grava com a chave de serviço, que fica só no servidor (Vercel).
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
