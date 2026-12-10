-- Pagamentos dos clientes (mensalidades e avulsos) com lembrete por e-mail no vencimento.
-- Só o administrador lê e altera (RLS). A equipe e os clientes não veem nada,
-- nem pela tela nem pela API. O envio automático usa a chave de serviço no servidor.

-- Dia do mês em que a mensalidade de cada contrato vence (1 a 31).
alter table public.contratos
  add column if not exists dia_vencimento smallint not null default 10
  check (dia_vencimento between 1 and 31);

create table if not exists public.pagamentos_clientes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  contrato_id uuid references public.contratos (id) on delete set null,
  tipo text not null default 'avulso' check (tipo in ('mensalidade', 'avulso')),
  descricao text not null,
  valor numeric(12, 2) not null check (valor >= 0),
  vencimento date not null,
  pago_em date,
  forma_pagamento text,
  observacoes text,
  enviar_lembrete boolean not null default true,
  lembrete_enviado_em timestamptz,
  criado_por uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pagamentos_clientes_vencimento_idx on public.pagamentos_clientes (vencimento);
create index if not exists pagamentos_clientes_cliente_idx on public.pagamentos_clientes (cliente_id);
-- Impede gerar a mesma mensalidade duas vezes no mesmo mês
create unique index if not exists pagamentos_clientes_mensalidade_unica
  on public.pagamentos_clientes (contrato_id, (date_trunc('month', vencimento::timestamp)))
  where contrato_id is not null;

drop trigger if exists pagamentos_clientes_updated_at on public.pagamentos_clientes;
create trigger pagamentos_clientes_updated_at before update on public.pagamentos_clientes
  for each row execute function public.touch_updated_at();

alter table public.pagamentos_clientes enable row level security;

drop policy if exists "admin: pagamentos de clientes" on public.pagamentos_clientes;
create policy "admin: pagamentos de clientes" on public.pagamentos_clientes
  for all using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.pagamentos_clientes to authenticated, service_role;
