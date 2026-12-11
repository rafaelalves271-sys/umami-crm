-- =====================================================================
-- Cursos e e-books da Umami (vitrine pública em /cursos)
-- Catálogo, alunos, pedidos (Mercado Pago) e acessos.
-- Só o administrador mexe nestas tabelas pelo CRM. A vitrine pública lê
-- pelo servidor, com a chave de serviço, e mostra apenas o que está publicado.
-- =====================================================================

create table public.cursos_produtos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo text not null,
  subtitulo text,
  descricao text,
  numero text,                 -- ex.: "01" (aparece na capa do catálogo)
  linha text,                  -- agrupa no catálogo (ex.: "Fotografia", "Restaurantes")
  -- pdf: e-book com checkout próprio | pacote: vários PDFs juntos | hotmart: botão leva para a Hotmart
  tipo text not null default 'pdf' check (tipo in ('pdf', 'pacote', 'hotmart')),
  preco numeric(10, 2) not null default 0 check (preco >= 0),
  preco_de numeric(10, 2) check (preco_de is null or preco_de >= 0), -- preço riscado (opcional)
  capa_path text,              -- bucket público cursos-capas
  arquivo_path text,           -- bucket privado cursos-arquivos (só tipo pdf)
  arquivo_nome text,
  link_hotmart text check (link_hotmart is null or link_hotmart ~ '^https://'),
  itens_pacote uuid[] not null default '{}',
  marca_dagua boolean not null default true,
  publicado boolean not null default false,
  ordem integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Quem baixou o e-book grátis ou comprou algo. O token abre a área do aluno.
create table public.cursos_alunos (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  nome text not null,
  whatsapp text,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  aceita_novidades boolean not null default true,
  link_enviado_em timestamptz, -- último e-mail de "recuperar acesso" (evita envios repetidos)
  created_at timestamptz not null default now()
);

create table public.cursos_pedidos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.cursos_alunos (id) on delete cascade,
  produto_id uuid references public.cursos_produtos (id) on delete set null,
  titulo text not null,        -- guardado para o histórico, mesmo se o produto mudar
  valor numeric(10, 2) not null,
  status text not null default 'pendente' check (status in ('pendente', 'pago', 'recusado', 'reembolsado')),
  metodo text,                 -- pix, cartao, gratis, cortesia...
  ip_hash text,                -- código do IP (limite de pedidos por hora; o IP em si não é guardado)
  mp_preferencia_id text,
  mp_pagamento_id text unique,
  pago_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cursos_pedidos_status_idx on public.cursos_pedidos (status, pago_em desc);
create index cursos_pedidos_ip_idx on public.cursos_pedidos (ip_hash, created_at desc);

-- O que cada aluno pode baixar. Um pacote libera cada e-book dele.
create table public.cursos_acessos (
  aluno_id uuid not null references public.cursos_alunos (id) on delete cascade,
  produto_id uuid not null references public.cursos_produtos (id) on delete cascade,
  pedido_id uuid references public.cursos_pedidos (id) on delete set null,
  copia_path text,             -- cópia com marca d'água (nome e e-mail do aluno)
  created_at timestamptz not null default now(),
  primary key (aluno_id, produto_id)
);

-- Registro de downloads (limite diário para evitar compartilhamento do link)
create table public.cursos_downloads (
  id bigint generated always as identity primary key,
  aluno_id uuid not null references public.cursos_alunos (id) on delete cascade,
  produto_id uuid not null references public.cursos_produtos (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index cursos_downloads_idx on public.cursos_downloads (aluno_id, created_at desc);

-- Textos da página de vendas (uma linha só), editados no CRM
create table public.cursos_pagina (
  id integer primary key default 1 check (id = 1),
  titulo text not null default 'Aprenda a fotografar comida que dá fome',
  subtitulo text not null default 'E-books e cursos práticos da Umami Estúdio Criativo, para quem vive de gastronomia.',
  sobre text not null default 'Somos a Umami Estúdio Criativo, especialistas em fotografia, vídeo e marketing para restaurantes.',
  numeros text not null default '9 anos de mercado
150+ empresas atendidas
Só gastronomia',
  para_quem text not null default 'Fotógrafos que querem entrar no mercado de gastronomia
Donos de restaurante que fazem as próprias fotos
Social medias que atendem bares e restaurantes',
  faq text not null default 'Como recebo o material?
Assim que o pagamento é aprovado, você recebe por e-mail o link da sua área do aluno, onde baixa os PDFs.

Quais as formas de pagamento?
Pix e cartão de crédito, pelo Mercado Pago.

E se eu não gostar?
Você tem 7 dias a partir da compra para pedir o reembolso, sem precisar explicar o motivo.',
  whatsapp text,               -- só números, com DDD e 55 (ex.: 5571999999999)
  instagram text,
  updated_at timestamptz not null default now()
);
insert into public.cursos_pagina (id) values (1) on conflict (id) do nothing;

create trigger cursos_produtos_updated_at before update on public.cursos_produtos
  for each row execute function public.touch_updated_at();
create trigger cursos_pedidos_updated_at before update on public.cursos_pedidos
  for each row execute function public.touch_updated_at();
create trigger cursos_pagina_updated_at before update on public.cursos_pagina
  for each row execute function public.touch_updated_at();

alter table public.cursos_produtos enable row level security;
alter table public.cursos_alunos enable row level security;
alter table public.cursos_pedidos enable row level security;
alter table public.cursos_acessos enable row level security;
alter table public.cursos_downloads enable row level security;
alter table public.cursos_pagina enable row level security;

create policy "admin: tudo" on public.cursos_produtos for all using (public.is_admin()) with check (public.is_admin());
create policy "admin: tudo" on public.cursos_alunos for all using (public.is_admin()) with check (public.is_admin());
create policy "admin: tudo" on public.cursos_pedidos for all using (public.is_admin()) with check (public.is_admin());
create policy "admin: tudo" on public.cursos_acessos for all using (public.is_admin()) with check (public.is_admin());
create policy "admin: tudo" on public.cursos_downloads for all using (public.is_admin()) with check (public.is_admin());
create policy "admin: tudo" on public.cursos_pagina for all using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on
  public.cursos_produtos, public.cursos_alunos, public.cursos_pedidos,
  public.cursos_acessos, public.cursos_downloads, public.cursos_pagina
to authenticated, service_role;

-- Capas: públicas (aparecem na vitrine). PDFs: privados, só por link temporário.
insert into storage.buckets (id, name, public) values
  ('cursos-capas', 'cursos-capas', true),
  ('cursos-arquivos', 'cursos-arquivos', false)
on conflict (id) do nothing;

create policy "admin: arquivos de cursos" on storage.objects for all
  using (bucket_id in ('cursos-capas', 'cursos-arquivos') and public.is_admin())
  with check (bucket_id in ('cursos-capas', 'cursos-arquivos') and public.is_admin());
