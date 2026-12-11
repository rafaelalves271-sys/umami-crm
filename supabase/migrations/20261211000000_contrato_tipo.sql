-- Contratos: tipo Mensal ou Avulso.
-- Mensal: valor por mês, gera mensalidade todo mês.
-- Avulso: valor único (trabalho pontual), gera uma cobrança só.

alter table public.contratos
  add column if not exists tipo text not null default 'mensal'
  check (tipo in ('mensal', 'avulso'));

-- Contratos que já existem com "avulso" no nome do pacote, ou de clientes
-- marcados como "sessão avulsa", passam a ser do tipo Avulso.
update public.contratos ct
   set tipo = 'avulso'
  from public.clientes c
 where c.id = ct.cliente_id
   and ct.tipo = 'mensal'
   and (ct.pacote ilike '%avuls%' or c.avulso);

-- Cliente com contrato avulso ativo e nenhum contrato mensal ativo
-- passa a aparecer como cliente avulso.
update public.clientes c
   set avulso = true
 where not c.avulso
   and exists (select 1 from public.contratos ct where ct.cliente_id = c.id and ct.ativo and ct.tipo = 'avulso')
   and not exists (select 1 from public.contratos ct where ct.cliente_id = c.id and ct.ativo and ct.tipo = 'mensal');
