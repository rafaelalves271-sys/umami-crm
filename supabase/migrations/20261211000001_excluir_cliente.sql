-- Exclusão de cliente sem perder o histórico de receita.
-- Ao excluir um cliente, os pagamentos JÁ RECEBIDOS continuam em Pagamentos (com o nome do cliente guardado);
-- todo o resto do cliente (contratos, contatos, posts, entregas, relatórios, briefings, solicitações,
-- linha do tempo e pagamentos não recebidos) é apagado.

-- Guarda o nome do cliente no pagamento, para continuar aparecendo depois que o cliente for excluído
alter table public.pagamentos_clientes add column if not exists cliente_nome text;

-- O pagamento pode ficar sem cliente (cliente excluído)
alter table public.pagamentos_clientes alter column cliente_id drop not null;

-- Antes: excluir o cliente apagava todos os pagamentos dele. Agora: o pagamento fica, só perde o vínculo.
alter table public.pagamentos_clientes drop constraint if exists pagamentos_clientes_cliente_id_fkey;
alter table public.pagamentos_clientes
  add constraint pagamentos_clientes_cliente_id_fkey
  foreign key (cliente_id) references public.clientes (id) on delete set null;
