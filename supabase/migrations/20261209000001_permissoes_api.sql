-- Desde 2026, tabelas novas no schema public não ficam acessíveis pela API
-- automaticamente: cada papel precisa de GRANT explícito.
-- https://supabase.com/changelog/45329
-- O GRANT libera a tabela; o RLS (migração anterior) continua decidindo quais linhas cada usuário vê.
-- O papel anon (visitante não logado) não recebe acesso a nenhuma tabela.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.profiles, public.clientes, public.contatos, public.contratos, public.leads,
  public.atividades, public.posts, public.versoes_arte, public.relatorios, public.solicitacoes
to authenticated, service_role;

grant execute on function
  public.meu_perfil(), public.is_equipe(), public.is_admin(), public.meu_cliente_id(),
  public.decidir_arte(uuid, public.decisao_arte, text), public.converter_lead(uuid)
to authenticated, service_role;
