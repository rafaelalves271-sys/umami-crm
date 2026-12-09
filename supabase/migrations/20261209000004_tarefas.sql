-- Tarefas da equipe em cada post: quem faz cada etapa da produção e até quando.

create type public.etapa_producao as enum ('roteiro', 'captacao', 'edicao', 'design', 'legenda', 'publicacao');

create table public.tarefas (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  etapa public.etapa_producao not null,
  responsavel_id uuid references public.profiles (id) on delete set null,
  prazo date,
  concluida_em timestamptz,
  created_at timestamptz not null default now()
);
create index tarefas_abertas_idx on public.tarefas (responsavel_id, prazo) where concluida_em is null;

alter table public.tarefas enable row level security;
create policy "equipe: tudo" on public.tarefas for all using (public.is_equipe()) with check (public.is_equipe());
grant select, insert, update, delete on public.tarefas to authenticated, service_role;
