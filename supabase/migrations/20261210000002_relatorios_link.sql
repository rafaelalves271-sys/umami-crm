-- Relatórios: link secreto para o cliente abrir o relatório sem login
-- e registro de quando o último aviso por e-mail foi enviado.

alter table public.relatorios
  add column if not exists token text unique
  default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

update public.relatorios
   set token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
 where token is null;

alter table public.relatorios alter column token set not null;

alter table public.relatorios add column if not exists avisado_em timestamptz;
