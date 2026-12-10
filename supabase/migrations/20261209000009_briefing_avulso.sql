-- Sessões avulsas: briefing de foto e vídeo por um link público (sem login).
-- O envio cria um lead no funil (ou entra num lead que já existe) com o briefing vinculado.
-- Quando o lead vira cliente, o briefing vai junto para a ficha do restaurante.
-- Clientes avulsos veem, na entrega das fotos, um convite para conhecer o plano mensal.

-- 1. Marcação de avulso no lead e no cliente
alter table public.leads add column if not exists avulso boolean not null default false;
alter table public.clientes add column if not exists avulso boolean not null default false;

-- 2. Briefing pode pertencer a um lead (antes de virar cliente)
alter table public.briefings alter column cliente_id drop not null;
alter table public.briefings add column if not exists lead_id uuid references public.leads (id) on delete cascade;
alter table public.briefings add column if not exists ip_hash text;
alter table public.briefings drop constraint if exists briefing_tem_dono;
alter table public.briefings add constraint briefing_tem_dono check (cliente_id is not null or lead_id is not null);
create index if not exists briefings_lead_idx on public.briefings (lead_id) where lead_id is not null;
create index if not exists briefings_ip_idx on public.briefings (ip_hash, created_at) where ip_hash is not null;

-- 3. Linha do tempo: vale para cliente e para lead
create or replace function public.registrar_briefing()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.atividades (cliente_id, lead_id, tipo, descricao, concluida_em, autor_id)
  values (
    new.cliente_id, new.lead_id, 'nota',
    case
      when new.cliente_id is null then 'Briefing de foto e vídeo recebido pelo link público'
      when new.tipo = 'foto_video' then 'Cliente enviou o briefing de foto e vídeo'
      else 'Cliente enviou o briefing de redes sociais'
    end,
    now(), new.enviado_por
  );
  return new;
end;
$$;

-- 4. Ao converter o lead em cliente, leva junto a marcação de avulso e os briefings
create or replace function public.converter_lead(p_lead_id uuid)
returns uuid
language plpgsql security invoker set search_path = public
as $$
declare
  v_lead public.leads;
  v_cliente_id uuid;
begin
  select * into v_lead from public.leads where id = p_lead_id;
  if v_lead.id is null then raise exception 'Lead não encontrado'; end if;
  if v_lead.cliente_id is not null then return v_lead.cliente_id; end if;

  insert into public.clientes (nome, cidade, responsavel_id, avulso)
  values (v_lead.restaurante, v_lead.cidade, v_lead.responsavel_id, v_lead.avulso)
  returning id into v_cliente_id;

  if coalesce(v_lead.contato_nome, '') <> '' then
    insert into public.contatos (cliente_id, nome, whatsapp, email)
    values (v_cliente_id, v_lead.contato_nome, v_lead.whatsapp, v_lead.email);
  end if;

  update public.leads set cliente_id = v_cliente_id, etapa = 'fechado' where id = p_lead_id;
  update public.atividades set cliente_id = v_cliente_id where lead_id = p_lead_id;
  update public.briefings set cliente_id = v_cliente_id where lead_id = p_lead_id and cliente_id is null;
  return v_cliente_id;
end;
$$;

grant execute on function public.converter_lead(uuid) to authenticated, service_role;
