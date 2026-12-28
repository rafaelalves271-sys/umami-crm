-- Agenda: sessões de captação (foto e vídeo) da equipe, vistas por mês na tela Agenda.
-- Pode rodar mais de uma vez sem erro.

create table if not exists public.sessoes (
  id uuid primary key default gen_random_uuid(),
  titulo text, -- o que vai ser captado; também identifica quem ainda não é cliente
  data date not null,
  inicio time,
  fim time,
  local text,
  observacoes text,
  cliente_id uuid references public.clientes (id) on delete cascade, -- opcional
  responsavel_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint sessoes_identificada check (cliente_id is not null or trim(coalesce(titulo, '')) <> ''),
  constraint sessoes_horario check (fim is null or (inicio is not null and fim > inicio))
);
create index if not exists sessoes_data_idx on public.sessoes (data);
create index if not exists sessoes_cliente_idx on public.sessoes (cliente_id);

alter table public.sessoes enable row level security;
drop policy if exists "equipe: tudo" on public.sessoes;
create policy "equipe: tudo" on public.sessoes for all using (public.is_equipe()) with check (public.is_equipe());
revoke all on public.sessoes from anon;
grant select, insert, update, delete on public.sessoes to authenticated, service_role;
