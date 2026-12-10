-- Financeiro: gastos mensais da empresa.
-- Só o administrador lê e altera (RLS). A equipe e os clientes não veem nada,
-- nem pela tela nem pela API.

create table public.categorias_gasto (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  ordem int not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.gastos (
  id uuid primary key default gen_random_uuid(),
  data date not null default current_date,
  descricao text not null,
  categoria_id uuid references public.categorias_gasto (id) on delete set null,
  valor numeric(12, 2) not null check (valor >= 0),
  forma_pagamento text,
  fixo boolean not null default false,
  pago boolean not null default true,
  observacoes text,
  criado_por uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gastos_data_idx on public.gastos (data);

create trigger gastos_updated_at before update on public.gastos
  for each row execute function public.touch_updated_at();

alter table public.categorias_gasto enable row level security;
alter table public.gastos enable row level security;

create policy "admin: categorias de gasto" on public.categorias_gasto for all using (public.is_admin()) with check (public.is_admin());
create policy "admin: gastos" on public.gastos for all using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.categorias_gasto, public.gastos to authenticated, service_role;

-- Categorias iniciais (dá para renomear, desativar e criar outras na tela Financeiro)
insert into public.categorias_gasto (nome, ordem) values
  ('Equipe e pró-labore', 1),
  ('Freelancers', 2),
  ('Aluguel e condomínio', 3),
  ('Contas (luz, água, internet, telefone)', 4),
  ('Softwares e assinaturas', 5),
  ('Equipamentos e manutenção', 6),
  ('Anúncios e marketing', 7),
  ('Transporte e combustível', 8),
  ('Alimentação', 9),
  ('Impostos e taxas', 10),
  ('Contabilidade e bancos', 11),
  ('Outros', 99);
