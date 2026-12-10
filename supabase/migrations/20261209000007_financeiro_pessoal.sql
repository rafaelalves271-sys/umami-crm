-- Financeiro pessoal: despesas de pessoa física do administrador, separadas das da empresa.
-- Cada despesa pessoal (e cada categoria pessoal) tem um dono e só o próprio dono vê,
-- mesmo que no futuro exista outro administrador.

create type public.escopo_financeiro as enum ('empresa', 'pessoal');

alter table public.categorias_gasto
  add column escopo public.escopo_financeiro not null default 'empresa',
  add column dono_id uuid references public.profiles (id) on delete cascade;
alter table public.gastos
  add column escopo public.escopo_financeiro not null default 'empresa',
  add column dono_id uuid references public.profiles (id) on delete cascade;

alter table public.categorias_gasto add constraint categorias_gasto_dono_check
  check ((escopo = 'empresa' and dono_id is null) or (escopo = 'pessoal' and dono_id is not null));
alter table public.gastos add constraint gastos_dono_check
  check ((escopo = 'empresa' and dono_id is null) or (escopo = 'pessoal' and dono_id is not null));

-- O nome da categoria passa a ser único dentro de cada área (empresa / pessoal de cada um)
alter table public.categorias_gasto drop constraint categorias_gasto_nome_key;
alter table public.categorias_gasto add constraint categorias_gasto_nome_key unique nulls not distinct (escopo, dono_id, nome);

create index gastos_escopo_data_idx on public.gastos (escopo, dono_id, data);

drop policy "admin: categorias de gasto" on public.categorias_gasto;
drop policy "admin: gastos" on public.gastos;

create policy "admin: categorias de gasto" on public.categorias_gasto for all
  using (public.is_admin() and (escopo = 'empresa' or dono_id = auth.uid()))
  with check (public.is_admin() and (escopo = 'empresa' or dono_id = auth.uid()));
create policy "admin: gastos" on public.gastos for all
  using (public.is_admin() and (escopo = 'empresa' or dono_id = auth.uid()))
  with check (public.is_admin() and (escopo = 'empresa' or dono_id = auth.uid()));
