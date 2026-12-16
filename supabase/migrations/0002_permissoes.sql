-- Projetos novos do Supabase não liberam as tabelas do schema public
-- para a API automaticamente. Sem isto, a equipe logada não lê nem grava.
-- As políticas de RLS da 0001 continuam valendo.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
