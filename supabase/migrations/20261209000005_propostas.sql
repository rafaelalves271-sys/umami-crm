-- Propostas comerciais geradas a partir do funil.
-- O cliente abre a proposta por um link secreto (token), sem login.

create type public.recorrencia_pacote as enum ('mensal', 'avulso');
create type public.status_proposta as enum ('rascunho', 'enviada', 'visualizada', 'aceita', 'recusada');

create table public.pacotes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  itens text[] not null default '{}',
  valor numeric(10, 2) not null default 0,
  recorrencia public.recorrencia_pacote not null default 'mensal',
  ativo boolean not null default true,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

create table public.propostas (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads (id) on delete set null,
  cliente_id uuid references public.clientes (id) on delete set null,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  restaurante text not null,
  contato_nome text,
  validade date not null default (current_date + 15),
  desconto_percentual numeric(5, 2) not null default 0 check (desconto_percentual between 0 and 100),
  observacoes text,
  condicoes text,
  status public.status_proposta not null default 'rascunho',
  visualizada_em timestamptz,
  respondida_em timestamptz,
  criado_por uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index propostas_lead_idx on public.propostas (lead_id);

create table public.proposta_itens (
  id uuid primary key default gen_random_uuid(),
  proposta_id uuid not null references public.propostas (id) on delete cascade,
  pacote_id uuid references public.pacotes (id) on delete set null,
  nome text not null,
  descricao text,
  itens text[] not null default '{}',
  valor numeric(10, 2) not null default 0,
  recorrencia public.recorrencia_pacote not null default 'mensal',
  quantidade int not null default 1 check (quantidade > 0),
  ordem int not null default 0
);

create trigger propostas_updated_at before update on public.propostas
  for each row execute function public.touch_updated_at();

alter table public.pacotes enable row level security;
alter table public.propostas enable row level security;
alter table public.proposta_itens enable row level security;

create policy "equipe: ler pacotes" on public.pacotes for select using (public.is_equipe());
create policy "admin: pacotes" on public.pacotes for all using (public.is_admin()) with check (public.is_admin());
create policy "equipe: tudo" on public.propostas for all using (public.is_equipe()) with check (public.is_equipe());
create policy "equipe: tudo" on public.proposta_itens for all using (public.is_equipe()) with check (public.is_equipe());

grant select, insert, update, delete on public.pacotes, public.propostas, public.proposta_itens to authenticated, service_role;

-- Pacotes iniciais com os serviços da página de proposta. Valores em branco: preencha em Configurações.
insert into public.pacotes (nome, descricao, itens, valor, recorrencia, ordem) values
  ('Gestão de redes sociais', 'Captação de conteúdo, criação e gestão do Instagram todo mês.',
   array['Captação de fotos e vídeos no restaurante', 'Criação dos posts e legendas', 'Gestão do Instagram', 'Relatório mensal'], 0, 'mensal', 1),
  ('Produção de foto e vídeo', 'Produção pontual de fotografia e vídeo gastronômico.',
   array['Food styling', 'Fotografia gastronômica', 'Vídeos para Reels e delivery', 'Pós-produção'], 0, 'avulso', 2);
