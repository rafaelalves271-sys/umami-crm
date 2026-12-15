-- =====================================================================
-- Adequação à LGPD (Lei 13.709/2018)
--  1. Permissões: visitante sem login (anon) sem acesso a nada; exclusão de cliente só pelo administrador
--  2. Consentimento e aviso de privacidade registrados no lead
--  3. Log de auditoria (quem criou, alterou, excluiu ou exportou dados pessoais)
--  4. Links públicos (entregas e relatórios) com data de expiração
--  5. Anonimização de cliente e rotina de retenção (prazos de guarda)
-- Pode rodar mais de uma vez sem erro.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Permissões
-- ---------------------------------------------------------------------
-- Projetos Supabase antigos davam acesso ao papel anon em toda tabela nova.
-- Aqui garantimos que o visitante sem login não lê nem grava nada pela API.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;

-- Funções de ação: só usuários logados (o RLS e as próprias funções conferem quem pode)
revoke execute on function public.decidir_arte(uuid, public.decisao_arte, text) from public, anon;
revoke execute on function public.converter_lead(uuid) from public, anon;
grant execute on function public.decidir_arte(uuid, public.decisao_arte, text) to authenticated, service_role;
grant execute on function public.converter_lead(uuid) to authenticated, service_role;

-- Clientes: a equipe lê, cria e altera; excluir é só do administrador (como já é na tela).
drop policy if exists "equipe: tudo" on public.clientes;
drop policy if exists "equipe: ler clientes" on public.clientes;
drop policy if exists "equipe: criar clientes" on public.clientes;
drop policy if exists "equipe: alterar clientes" on public.clientes;
drop policy if exists "admin: excluir clientes" on public.clientes;
create policy "equipe: ler clientes" on public.clientes for select using (public.is_equipe());
create policy "equipe: criar clientes" on public.clientes for insert with check (public.is_equipe());
create policy "equipe: alterar clientes" on public.clientes for update using (public.is_equipe()) with check (public.is_equipe());
create policy "admin: excluir clientes" on public.clientes for delete using (public.is_admin());

-- Perfil: o próprio usuário pode trocar o nome, mas não o e-mail (que recebe os avisos).
drop policy if exists "perfil: atualizar o próprio nome" on public.profiles;
create policy "perfil: atualizar o próprio nome" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and perfil = public.meu_perfil()
              and cliente_id is not distinct from (select p.cliente_id from public.profiles p where p.id = auth.uid())
              and email = (select p.email from public.profiles p where p.id = auth.uid()));

-- ---------------------------------------------------------------------
-- 2. Consentimento e aviso de privacidade
-- ---------------------------------------------------------------------
alter table public.leads add column if not exists aviso_privacidade_em timestamptz;
alter table public.leads add column if not exists aviso_privacidade_versao text;
alter table public.leads add column if not exists consentimento_marketing boolean not null default false;
alter table public.leads add column if not exists consentimento_marketing_em timestamptz;

-- ---------------------------------------------------------------------
-- 3. Log de auditoria
-- Guarda QUEM fez, O QUÊ, EM QUAL registro e QUAIS campos mudaram.
-- Não guarda os valores, para o próprio log não virar uma cópia dos dados pessoais.
-- ---------------------------------------------------------------------
create table if not exists public.auditoria (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  usuario_id uuid,              -- sem chave estrangeira: o registro fica mesmo se o usuário for removido
  usuario_email text,
  acao text not null,           -- insert, update, delete, exportacao, login, anonimizacao, retencao, link_renovado
  tabela text,
  registro_id text,
  campos text[],
  detalhe text
);
create index if not exists auditoria_data_idx on public.auditoria (created_at desc);
create index if not exists auditoria_registro_idx on public.auditoria (tabela, registro_id);

alter table public.auditoria enable row level security;
drop policy if exists "admin: ler auditoria" on public.auditoria;
create policy "admin: ler auditoria" on public.auditoria for select using (public.is_admin());
-- Ninguém altera nem apaga o log pela API; só as funções abaixo e a rotina de retenção escrevem nele.
revoke all on public.auditoria from anon, authenticated;
grant select on public.auditoria to authenticated;
grant all on public.auditoria to service_role;

create or replace function public.auditar()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_campos text[];
begin
  if tg_op in ('UPDATE', 'DELETE') then v_old := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then v_new := to_jsonb(new); end if;

  if tg_op = 'UPDATE' then
    select array_agg(k order by k) into v_campos
      from jsonb_object_keys(v_new) as k
     where v_new -> k is distinct from v_old -> k
       and k not in ('updated_at', 'posicao');
    if v_campos is null then return new; end if;
  end if;

  insert into public.auditoria (usuario_id, usuario_email, acao, tabela, registro_id, campos)
  values (
    auth.uid(),
    (select email from public.profiles where id = auth.uid()),
    lower(tg_op),
    tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id'),
    v_campos
  );
  return coalesce(new, old);
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'clientes', 'contatos', 'contratos', 'leads', 'profiles', 'briefings',
    'propostas', 'pagamentos_clientes', 'entregas', 'relatorios', 'solicitacoes'
  ] loop
    execute format('drop trigger if exists auditoria on public.%I', t);
    execute format('create trigger auditoria after insert or update or delete on public.%I for each row execute function public.auditar()', t);
  end loop;
end;
$$;

-- Registro manual de ações que não mudam tabela (login, exportação de dados, etc.)
create or replace function public.registrar_auditoria(p_acao text, p_tabela text default null, p_registro_id text default null, p_detalhe text default null)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Sem permissão';
  end if;
  insert into public.auditoria (usuario_id, usuario_email, acao, tabela, registro_id, detalhe)
  values (auth.uid(), (select email from public.profiles where id = auth.uid()),
          left(p_acao, 40), left(p_tabela, 60), left(p_registro_id, 80), left(p_detalhe, 500));
end;
$$;
revoke execute on function public.registrar_auditoria(text, text, text, text) from public, anon;
grant execute on function public.registrar_auditoria(text, text, text, text) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 4. Links públicos com expiração
-- O link de entrega/relatório vale 90 dias. Reenviar o aviso ou clicar em
-- "Gerar novo link" na ficha renova o prazo (e troca o link se já tiver vencido).
-- ---------------------------------------------------------------------
alter table public.entregas add column if not exists link_expira_em timestamptz default (now() + interval '90 days');
alter table public.relatorios add column if not exists link_expira_em timestamptz default (now() + interval '90 days');
update public.entregas set link_expira_em = now() + interval '90 days' where link_expira_em is null;
update public.relatorios set link_expira_em = now() + interval '90 days' where link_expira_em is null;

-- ---------------------------------------------------------------------
-- 5. Anonimização e retenção
-- ---------------------------------------------------------------------
alter table public.clientes add column if not exists encerrado_em timestamptz;
alter table public.clientes add column if not exists anonimizado_em timestamptz;
update public.clientes set encerrado_em = now() where status = 'encerrado' and encerrado_em is null;

-- Guarda quando o cliente ficou inativo (base para o prazo de retenção)
create or replace function public.marcar_encerramento()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'encerrado' and (tg_op = 'INSERT' or old.status is distinct from 'encerrado') then
    new.encerrado_em := now();
  elsif new.status <> 'encerrado' then
    new.encerrado_em := null;
  end if;
  return new;
end;
$$;
drop trigger if exists clientes_encerrado_em on public.clientes;
create trigger clientes_encerrado_em before insert or update of status on public.clientes
  for each row execute function public.marcar_encerramento();

/*
 Anonimiza um cliente: apaga contatos, linha do tempo, briefings, pedidos, posts, entregas,
 e relatórios, e troca o nome por "Cliente anonimizado".
 Mantém o contrato e os pagamentos (sem o nome), que a lei fiscal manda guardar.
 Os logins da área do cliente e os arquivos no Storage são apagados pelo servidor
 antes desta função (src/lib/privacidade-servidor.ts).
*/
create or replace function public.anonimizar_cliente(p_cliente_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_rotulo text := 'Cliente anonimizado ' || left(p_cliente_id::text, 8);
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Sem permissão';
  end if;
  if auth.uid() is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Sem permissão';
  end if;
  if not exists (select 1 from public.clientes where id = p_cliente_id) then
    raise exception 'Cliente não encontrado';
  end if;

  update public.propostas
     set restaurante = v_rotulo, contato_nome = null, observacoes = null
   where cliente_id = p_cliente_id
      or lead_id in (select id from public.leads where cliente_id = p_cliente_id);
  delete from public.leads where cliente_id = p_cliente_id;
  delete from public.contatos where cliente_id = p_cliente_id;
  delete from public.atividades where cliente_id = p_cliente_id;
  delete from public.briefings where cliente_id = p_cliente_id;
  delete from public.solicitacoes where cliente_id = p_cliente_id;
  delete from public.posts where cliente_id = p_cliente_id;
  delete from public.entregas where cliente_id = p_cliente_id;
  delete from public.relatorios where cliente_id = p_cliente_id;
  update public.pagamentos_clientes set cliente_nome = v_rotulo, observacoes = null where cliente_id = p_cliente_id;

  update public.clientes
     set nome = v_rotulo, cidade = null, instagram = null, ifood = null, site = null,
         observacoes = null, responsavel_id = null, status = 'encerrado', anonimizado_em = now()
   where id = p_cliente_id;

  perform public.registrar_auditoria('anonimizacao', 'clientes', p_cliente_id::text, null);
end;
$$;
revoke execute on function public.anonimizar_cliente(uuid) from public, anon;
grant execute on function public.anonimizar_cliente(uuid) to authenticated, service_role;

/*
 Rotina de retenção, chamada uma vez por mês pelo servidor (/api/cron/retencao).
 Prazos padrão (altere aqui se o seu contador ou advogado indicar outros):
   - lead que não virou cliente, parado há 2 anos: apagado (com briefings e linha do tempo)
   - código de IP dos briefings públicos (só serve contra robôs): apagado após 7 dias
   - nome em pagamentos de clientes excluídos, após 6 anos: trocado por "Cliente excluído"
   - log de auditoria: guardado por 2 anos
 Clientes inativos há mais de 5 anos são devolvidos para o servidor anonimizar (ele apaga os arquivos também).
*/
create or replace function public.aplicar_retencao(
  p_anos_lead int default 2,
  p_dias_ip int default 7,
  p_anos_pagamento int default 6,
  p_anos_auditoria int default 2
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_leads int;
  v_ips int;
  v_pagamentos int;
  v_auditoria int;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Sem permissão';
  end if;

  delete from public.propostas
   where cliente_id is null
     and lead_id in (select id from public.leads
                      where cliente_id is null and updated_at < now() - make_interval(years => p_anos_lead));
  delete from public.leads
   where cliente_id is null and updated_at < now() - make_interval(years => p_anos_lead);
  get diagnostics v_leads = row_count;

  update public.briefings set ip_hash = null
   where ip_hash is not null and created_at < now() - make_interval(days => p_dias_ip);
  get diagnostics v_ips = row_count;

  update public.pagamentos_clientes set cliente_nome = 'Cliente excluído', observacoes = null
   where cliente_id is null and cliente_nome is distinct from 'Cliente excluído'
     and vencimento < (now() - make_interval(years => p_anos_pagamento))::date;
  get diagnostics v_pagamentos = row_count;

  delete from public.auditoria where created_at < now() - make_interval(years => p_anos_auditoria);
  get diagnostics v_auditoria = row_count;

  insert into public.auditoria (acao, detalhe)
  values ('retencao', format('leads apagados: %s; IPs limpos: %s; pagamentos anonimizados: %s; registros de log apagados: %s',
                             v_leads, v_ips, v_pagamentos, v_auditoria));

  return jsonb_build_object('leads_apagados', v_leads, 'ips_limpos', v_ips,
                            'pagamentos_anonimizados', v_pagamentos, 'auditoria_apagada', v_auditoria);
end;
$$;
revoke execute on function public.aplicar_retencao(int, int, int, int) from public, anon, authenticated;
grant execute on function public.aplicar_retencao(int, int, int, int) to service_role;

-- Clientes inativos há mais tempo que o prazo, ainda não anonimizados
create or replace function public.clientes_para_anonimizar(p_anos int default 5)
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select id from public.clientes
   where status = 'encerrado' and anonimizado_em is null
     and encerrado_em < now() - make_interval(years => p_anos)
$$;
revoke execute on function public.clientes_para_anonimizar(int) from public, anon, authenticated;
grant execute on function public.clientes_para_anonimizar(int) to service_role;
