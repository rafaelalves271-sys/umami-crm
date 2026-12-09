-- =====================================================================
-- Umami CRM: esquema inicial
-- Área interna (equipe) + área do cliente (restaurantes)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.perfil_usuario as enum ('admin', 'equipe', 'cliente');
create type public.tipo_restaurante as enum ('salao', 'delivery', 'ambos');
create type public.status_cliente as enum ('ativo', 'pausado', 'encerrado');
create type public.etapa_funil as enum (
  'lead_novo', 'primeiro_contato', 'reuniao_marcada',
  'proposta_enviada', 'negociacao', 'fechado', 'perdido'
);
create type public.origem_lead as enum ('instagram', 'indicacao', 'prospeccao', 'site', 'outro');
create type public.tipo_atividade as enum ('nota', 'ligacao', 'reuniao', 'whatsapp', 'email', 'followup');
create type public.formato_post as enum ('feed', 'reels', 'stories', 'video', 'carrossel');
create type public.status_post as enum ('em_producao', 'aguardando_aprovacao', 'ajuste_solicitado', 'aprovado', 'publicado');
create type public.decisao_arte as enum ('pendente', 'aprovada', 'ajuste');
create type public.status_solicitacao as enum ('aberta', 'em_andamento', 'aguardando_cliente', 'concluida');

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo public.tipo_restaurante not null default 'ambos',
  cidade text,
  instagram text,
  ifood text,
  site text,
  status public.status_cliente not null default 'ativo',
  responsavel_id uuid,
  observacoes text,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  email text not null default '',
  perfil public.perfil_usuario not null default 'cliente',
  cliente_id uuid references public.clientes (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.clientes
  add constraint clientes_responsavel_fk
  foreign key (responsavel_id) references public.profiles (id) on delete set null;

create table public.contatos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  nome text not null,
  cargo text,
  whatsapp text,
  email text,
  created_at timestamptz not null default now()
);

-- Valores de contrato: visíveis só para o administrador
create table public.contratos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  pacote text not null,
  valor_mensal numeric(10, 2) not null default 0,
  inicio date not null default current_date,
  renovacao date,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  restaurante text not null,
  contato_nome text,
  whatsapp text,
  email text,
  cidade text,
  etapa public.etapa_funil not null default 'lead_novo',
  valor_estimado numeric(10, 2),
  origem public.origem_lead not null default 'outro',
  proximo_passo text,
  motivo_perda text,
  responsavel_id uuid references public.profiles (id) on delete set null,
  cliente_id uuid references public.clientes (id) on delete set null,
  posicao double precision not null default extract(epoch from now()),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint perda_tem_motivo check (etapa <> 'perdido' or coalesce(trim(motivo_perda), '') <> '')
);

-- Linha do tempo + follow-ups (um follow-up é uma atividade com data_prevista)
create table public.atividades (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads (id) on delete cascade,
  cliente_id uuid references public.clientes (id) on delete cascade,
  tipo public.tipo_atividade not null default 'nota',
  descricao text not null,
  data_prevista timestamptz,
  concluida_em timestamptz,
  responsavel_id uuid references public.profiles (id) on delete set null,
  autor_id uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint atividade_tem_alvo check (lead_id is not null or cliente_id is not null)
);
create index atividades_followups_idx on public.atividades (data_prevista) where concluida_em is null and data_prevista is not null;

-- Calendário de conteúdo
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  data_publicacao date not null,
  formato public.formato_post not null default 'feed',
  titulo text not null,
  legenda text,
  status public.status_post not null default 'em_producao',
  prazo_aprovacao date,
  created_at timestamptz not null default now()
);
create index posts_cliente_data_idx on public.posts (cliente_id, data_publicacao);

create table public.versoes_arte (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  numero int not null,
  arquivo_path text not null,
  decisao public.decisao_arte not null default 'pendente',
  comentario_cliente text,
  decidido_por uuid references public.profiles (id) on delete set null,
  decidido_em timestamptz,
  created_at timestamptz not null default now(),
  unique (post_id, numero)
);

create table public.relatorios (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  mes date not null, -- primeiro dia do mês
  arquivo_path text not null,
  resumo text,
  created_at timestamptz not null default now(),
  unique (cliente_id, mes)
);

create table public.solicitacoes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  titulo text not null,
  descricao text,
  status public.status_solicitacao not null default 'aberta',
  responsavel_id uuid references public.profiles (id) on delete set null,
  aberta_por uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Funções auxiliares de permissão
-- ---------------------------------------------------------------------
create or replace function public.meu_perfil()
returns public.perfil_usuario
language sql stable security definer set search_path = public
as $$ select perfil from public.profiles where id = auth.uid() $$;

create or replace function public.is_equipe()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select perfil in ('admin', 'equipe') from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select perfil = 'admin' from public.profiles where id = auth.uid()), false) $$;

create or replace function public.meu_cliente_id()
returns uuid
language sql stable security definer set search_path = public
as $$ select cliente_id from public.profiles where id = auth.uid() and perfil = 'cliente' $$;

-- Novo usuário no Auth => cria perfil. Perfil e restaurante vêm do convite
-- (metadados definidos pelo servidor com a chave de serviço). Cadastro público
-- deve ficar desligado no painel do Supabase.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nome, email, perfil, cliente_id)
  values (
    new.id,
    coalesce(new.raw_app_meta_data ->> 'nome', new.raw_user_meta_data ->> 'nome', ''),
    coalesce(new.email, ''),
    coalesce((new.raw_app_meta_data ->> 'perfil')::public.perfil_usuario, 'cliente'),
    (new.raw_app_meta_data ->> 'cliente_id')::uuid
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at automático
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger leads_updated_at before update on public.leads
  for each row execute function public.touch_updated_at();
create trigger solicitacoes_updated_at before update on public.solicitacoes
  for each row execute function public.touch_updated_at();

-- O cliente decide sobre a arte apenas por esta função
create or replace function public.decidir_arte(p_versao_id uuid, p_decisao public.decisao_arte, p_comentario text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_post_id uuid;
  v_cliente_id uuid;
begin
  if p_decisao not in ('aprovada', 'ajuste') then
    raise exception 'Decisão inválida';
  end if;
  if p_decisao = 'ajuste' and coalesce(trim(p_comentario), '') = '' then
    raise exception 'Descreva o ajuste desejado';
  end if;

  select v.post_id, p.cliente_id into v_post_id, v_cliente_id
  from public.versoes_arte v join public.posts p on p.id = v.post_id
  where v.id = p_versao_id;

  if v_post_id is null or (v_cliente_id is distinct from public.meu_cliente_id() and not public.is_equipe()) then
    raise exception 'Sem permissão';
  end if;

  update public.versoes_arte
     set decisao = p_decisao, comentario_cliente = p_comentario,
         decidido_por = auth.uid(), decidido_em = now()
   where id = p_versao_id;

  update public.posts
     set status = case when p_decisao = 'aprovada' then 'aprovado'::public.status_post
                       else 'ajuste_solicitado'::public.status_post end
   where id = v_post_id;
end;
$$;

-- Fechar um lead cria o cliente e liga os dois
create or replace function public.converter_lead(p_lead_id uuid)
returns uuid
language plpgsql security invoker set search_path = public
as $$
declare
  v_lead public.leads;
  v_cliente_id uuid;
begin
  select * into v_lead from public.leads where id = p_lead_id;
  if v_lead.id is null then raise exception 'Lead não encontrado'; end if;
  if v_lead.cliente_id is not null then return v_lead.cliente_id; end if;

  insert into public.clientes (nome, cidade, responsavel_id)
  values (v_lead.restaurante, v_lead.cidade, v_lead.responsavel_id)
  returning id into v_cliente_id;

  if coalesce(v_lead.contato_nome, '') <> '' then
    insert into public.contatos (cliente_id, nome, whatsapp, email)
    values (v_cliente_id, v_lead.contato_nome, v_lead.whatsapp, v_lead.email);
  end if;

  update public.leads set cliente_id = v_cliente_id, etapa = 'fechado' where id = p_lead_id;
  update public.atividades set cliente_id = v_cliente_id where lead_id = p_lead_id;
  return v_cliente_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Segurança por linha (RLS)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clientes enable row level security;
alter table public.contatos enable row level security;
alter table public.contratos enable row level security;
alter table public.leads enable row level security;
alter table public.atividades enable row level security;
alter table public.posts enable row level security;
alter table public.versoes_arte enable row level security;
alter table public.relatorios enable row level security;
alter table public.solicitacoes enable row level security;

-- profiles
create policy "perfil: ler o próprio" on public.profiles for select using (id = auth.uid());
create policy "perfil: equipe lê todos" on public.profiles for select using (public.is_equipe());
create policy "perfil: admin altera" on public.profiles for update using (public.is_admin()) with check (public.is_admin());
create policy "perfil: atualizar o próprio nome" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and perfil = public.meu_perfil()
              and cliente_id is not distinct from (select p.cliente_id from public.profiles p where p.id = auth.uid()));

-- Equipe: acesso total às tabelas operacionais
create policy "equipe: tudo" on public.clientes for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.contatos for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.leads for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.atividades for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.posts for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.versoes_arte for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.relatorios for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.solicitacoes for all using (public.is_equipe()) with check (public.is_equipe());

-- Contratos: só o administrador
create policy "admin: contratos" on public.contratos for all using (public.is_admin()) with check (public.is_admin());

-- Cliente: só os dados do próprio restaurante
create policy "cliente: ver o restaurante" on public.clientes for select using (id = public.meu_cliente_id());
create policy "cliente: ver posts" on public.posts for select using (cliente_id = public.meu_cliente_id());
create policy "cliente: ver versões" on public.versoes_arte for select
  using (exists (select 1 from public.posts p where p.id = post_id and p.cliente_id = public.meu_cliente_id()));
create policy "cliente: ver relatórios" on public.relatorios for select using (cliente_id = public.meu_cliente_id());
create policy "cliente: ver solicitações" on public.solicitacoes for select using (cliente_id = public.meu_cliente_id());
create policy "cliente: abrir solicitação" on public.solicitacoes for insert
  with check (cliente_id = public.meu_cliente_id() and status = 'aberta');

grant execute on function public.decidir_arte(uuid, public.decisao_arte, text) to authenticated;
grant execute on function public.converter_lead(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Armazenamento de arquivos (privado). Caminho: <cliente_id>/<arquivo>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('artes', 'artes', false), ('relatorios', 'relatorios', false)
on conflict (id) do nothing;

create policy "equipe: arquivos" on storage.objects for all
  using (bucket_id in ('artes', 'relatorios') and public.is_equipe())
  with check (bucket_id in ('artes', 'relatorios') and public.is_equipe());

create policy "cliente: ler arquivos do restaurante" on storage.objects for select
  using (bucket_id in ('artes', 'relatorios')
         and (storage.foldername(name))[1] = public.meu_cliente_id()::text);
