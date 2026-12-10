-- Entregas: link secreto para o cliente ver e baixar as fotos sem login
-- (útil para clientes de sessão avulsa, que normalmente não têm acesso à área do cliente).

alter table public.entregas
  add column if not exists token text unique
  default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

-- Entregas que já existiam ganham um link também
update public.entregas
   set token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
 where token is null;

alter table public.entregas alter column token set not null;
