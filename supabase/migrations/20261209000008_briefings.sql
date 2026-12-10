-- Briefings: o cliente preenche pela área do cliente e a equipe lê na ficha do restaurante.
-- Dois tipos: 'foto_video' (para cada sessão de fotos e vídeos) e 'redes_sociais'
-- (gerenciamento das redes). Cada envio fica guardado, então dá para ver o histórico.

create table if not exists public.briefings (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  tipo text not null check (tipo in ('foto_video', 'redes_sociais')),
  respostas jsonb not null default '{}'::jsonb,
  enviado_por uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists briefings_cliente_idx on public.briefings (cliente_id, tipo, created_at desc);

alter table public.briefings enable row level security;

drop policy if exists "equipe: tudo" on public.briefings;
drop policy if exists "cliente: ver briefings" on public.briefings;
drop policy if exists "cliente: enviar briefing" on public.briefings;

create policy "equipe: tudo" on public.briefings for all using (public.is_equipe()) with check (public.is_equipe());
create policy "cliente: ver briefings" on public.briefings for select using (cliente_id = public.meu_cliente_id());
create policy "cliente: enviar briefing" on public.briefings for insert
  with check (cliente_id = public.meu_cliente_id() and enviado_por = auth.uid());

grant select, insert, update, delete on public.briefings to authenticated, service_role;

-- Briefing enviado entra na linha do tempo do restaurante
create or replace function public.registrar_briefing()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.atividades (cliente_id, tipo, descricao, concluida_em, autor_id)
  values (
    new.cliente_id, 'nota',
    case new.tipo when 'foto_video' then 'Cliente enviou o briefing de foto e vídeo'
                  else 'Cliente enviou o briefing de redes sociais' end,
    now(), new.enviado_por
  );
  return new;
end;
$$;

drop trigger if exists briefings_na_linha_do_tempo on public.briefings;
create trigger briefings_na_linha_do_tempo
  after insert on public.briefings
  for each row execute function public.registrar_briefing();
