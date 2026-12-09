-- Área do cliente: registra na linha do tempo as decisões e pedidos do cliente.

create or replace function public.decidir_arte(p_versao_id uuid, p_decisao public.decisao_arte, p_comentario text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_post public.posts;
  v_numero int;
begin
  if p_decisao not in ('aprovada', 'ajuste') then
    raise exception 'Decisão inválida';
  end if;
  if p_decisao = 'ajuste' and coalesce(trim(p_comentario), '') = '' then
    raise exception 'Descreva o ajuste desejado';
  end if;

  select p.* into v_post
  from public.versoes_arte v join public.posts p on p.id = v.post_id
  where v.id = p_versao_id;

  if v_post.id is null or (v_post.cliente_id is distinct from public.meu_cliente_id() and not public.is_equipe()) then
    raise exception 'Sem permissão';
  end if;

  select numero into v_numero from public.versoes_arte where id = p_versao_id;

  update public.versoes_arte
     set decisao = p_decisao, comentario_cliente = nullif(trim(p_comentario), ''),
         decidido_por = auth.uid(), decidido_em = now()
   where id = p_versao_id;

  update public.posts
     set status = case when p_decisao = 'aprovada' then 'aprovado'::public.status_post
                       else 'ajuste_solicitado'::public.status_post end
   where id = v_post.id;

  insert into public.atividades (cliente_id, tipo, descricao, concluida_em, autor_id)
  values (
    v_post.cliente_id, 'nota',
    case when p_decisao = 'aprovada'
      then format('Cliente aprovou "%s" (versão %s)', v_post.titulo, v_numero)
      else format('Cliente pediu ajuste em "%s" (versão %s): %s', v_post.titulo, v_numero, trim(p_comentario))
    end,
    now(), auth.uid()
  );
end;
$$;

grant execute on function public.decidir_arte(uuid, public.decisao_arte, text) to authenticated, service_role;

-- Pedido aberto pelo cliente entra na linha do tempo do restaurante
create or replace function public.registrar_solicitacao()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.atividades (cliente_id, tipo, descricao, concluida_em, autor_id)
  values (new.cliente_id, 'nota', format('Nova solicitação: %s', new.titulo), now(), new.aberta_por);
  return new;
end;
$$;

create trigger solicitacoes_na_linha_do_tempo
  after insert on public.solicitacoes
  for each row execute function public.registrar_solicitacao();
