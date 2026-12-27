-- Tarefas do dia: lista livre de afazeres da equipe (agendar sessão, fazer follow-up, criar arte...).
-- É separada de public.tarefas, que guarda as etapas de produção de cada post.
-- Pode rodar mais de uma vez sem erro.

create table if not exists public.tarefas_dia (
  id uuid primary key default gen_random_uuid(),
  descricao text not null check (trim(descricao) <> ''),
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  cliente_id uuid references public.clientes (id) on delete cascade, -- opcional
  responsavel_id uuid references public.profiles (id) on delete set null,
  concluida_em timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists tarefas_dia_abertas_idx on public.tarefas_dia (responsavel_id, data) where concluida_em is null;
create index if not exists tarefas_dia_cliente_idx on public.tarefas_dia (cliente_id);

alter table public.tarefas_dia enable row level security;
drop policy if exists "equipe: tudo" on public.tarefas_dia;
create policy "equipe: tudo" on public.tarefas_dia for all using (public.is_equipe()) with check (public.is_equipe());
revoke all on public.tarefas_dia from anon;
grant select, insert, update, delete on public.tarefas_dia to authenticated, service_role;
