-- CRM DigitalFaz: base da primeira versão (leads, funil e diagnóstico)

create type etapa_funil as enum (
  'novo',
  'qualificado',
  'diagnostico_revisao',
  'diagnostico_enviado',
  'proposta_enviada',
  'cliente',
  'perdido'
);

create type origem_lead as enum ('whatsapp', 'instagram', 'site', 'anuncio', 'indicacao', 'outro');

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  funcao text not null default 'equipe',
  criado_em timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  empresa text,
  segmento text,
  cidade text,
  telefone text,
  instagram text,
  site text,
  origem origem_lead not null default 'outro',
  etapa etapa_funil not null default 'novo',
  responsavel uuid references public.perfis (id),
  motivo_perda text,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index leads_etapa_idx on public.leads (etapa);

-- Histórico de cada lead: mudanças de etapa, notas e eventos dos agentes
create table public.lead_eventos (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.leads (id) on delete cascade,
  tipo text not null, -- 'etapa', 'nota', 'diagnostico', 'chatbot'
  descricao text not null,
  autor uuid references public.perfis (id),
  criado_em timestamptz not null default now()
);

create index lead_eventos_lead_idx on public.lead_eventos (lead_id, criado_em desc);

create type status_diagnostico as enum ('rodando', 'em_revisao', 'aprovado', 'enviado', 'erro');

create table public.diagnosticos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  site text not null,
  status status_diagnostico not null default 'rodando',
  notas jsonb,        -- notas do Google por dispositivo e categoria
  achados jsonb,      -- auditorias que falharam, vindas do PageSpeed
  relatorio jsonb,    -- texto gerado pelo Claude: resumo, pontos fracos, soluções
  erro text,
  revisado_por uuid references public.perfis (id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index diagnosticos_lead_idx on public.diagnosticos (lead_id, criado_em desc);

-- atualizado_em automático
create function public.tocar_atualizado_em() returns trigger language plpgsql as $$
begin
  new.atualizado_em = now();
  return new;
end $$;

create trigger leads_atualizado before update on public.leads
  for each row execute function public.tocar_atualizado_em();
create trigger diagnosticos_atualizado before update on public.diagnosticos
  for each row execute function public.tocar_atualizado_em();

-- Perfil criado junto com o usuário
create function public.criar_perfil() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome) values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', new.email));
  return new;
end $$;

create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- Segurança: só a equipe logada acessa. Não há cadastro público;
-- os usuários são convidados pelo painel do Supabase.
alter table public.perfis enable row level security;
alter table public.leads enable row level security;
alter table public.lead_eventos enable row level security;
alter table public.diagnosticos enable row level security;

create policy "equipe lê perfis" on public.perfis for select to authenticated using (true);
create policy "cada um edita o próprio perfil" on public.perfis for update to authenticated using (id = auth.uid());

create policy "equipe gerencia leads" on public.leads for all to authenticated using (true) with check (true);
create policy "equipe gerencia eventos" on public.lead_eventos for all to authenticated using (true) with check (true);
create policy "equipe gerencia diagnósticos" on public.diagnosticos for all to authenticated using (true) with check (true);
