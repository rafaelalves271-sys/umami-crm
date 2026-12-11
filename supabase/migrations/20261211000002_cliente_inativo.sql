-- Cliente inativo (status 'encerrado', mostrado como "Inativo") perde a área do cliente.
-- Todas as regras de acesso do portal usam meu_cliente_id(); se o restaurante
-- estiver inativo ela passa a devolver vazio, e o login do cliente não enxerga mais nada.
-- Nada é apagado: ao ativar de novo, o acesso volta.
create or replace function public.meu_cliente_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select p.cliente_id
    from public.profiles p
    join public.clientes c on c.id = p.cliente_id
   where p.id = auth.uid()
     and p.perfil = 'cliente'
     and c.status <> 'encerrado'
$$;
