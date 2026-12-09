-- Entregas: fotos e vídeos finais que o cliente baixa pela área do cliente.
-- Cada entrega pode ter arquivos no Storage e/ou um link externo (Google Drive, WeTransfer)
-- para vídeos maiores que o limite de envio do plano do Supabase.

create table public.entregas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  titulo text not null,
  descricao text,
  link_externo text,
  criado_por uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index entregas_cliente_idx on public.entregas (cliente_id, created_at desc);

create table public.entrega_arquivos (
  id uuid primary key default gen_random_uuid(),
  entrega_id uuid not null references public.entregas (id) on delete cascade,
  arquivo_path text not null,
  nome text not null,
  tamanho bigint,
  tipo text,
  created_at timestamptz not null default now()
);

alter table public.entregas enable row level security;
alter table public.entrega_arquivos enable row level security;

create policy "equipe: tudo" on public.entregas for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.entrega_arquivos for all using (public.is_equipe()) with check (public.is_equipe());
create policy "cliente: ver entregas" on public.entregas for select using (cliente_id = public.meu_cliente_id());
create policy "cliente: ver arquivos" on public.entrega_arquivos for select
  using (exists (select 1 from public.entregas e where e.id = entrega_id and e.cliente_id = public.meu_cliente_id()));

grant select, insert, update, delete on public.entregas, public.entrega_arquivos to authenticated, service_role;

insert into storage.buckets (id, name, public) values ('entregas', 'entregas', false)
on conflict (id) do nothing;

create policy "equipe: arquivos de entregas" on storage.objects for all
  using (bucket_id = 'entregas' and public.is_equipe())
  with check (bucket_id = 'entregas' and public.is_equipe());

create policy "cliente: baixar entregas" on storage.objects for select
  using (bucket_id = 'entregas' and (storage.foldername(name))[1] = public.meu_cliente_id()::text);
