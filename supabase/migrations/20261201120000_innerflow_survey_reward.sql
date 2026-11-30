-- ============================================================================
-- Inner Flow · Encuestas privadas: regalo con folio (ticket)
-- Proyecto Supabase: Caja Noble (vxehpafrsknxkrpkoqah). SOLO objetos innerflow_*.
--
-- Requiere: 20261130180000_innerflow_survey_v2.sql
--
--   1. Columnas del regalo en innerflow_survey_responses:
--        reward_code             IF-ENC-XXXXX, único (lo genera el navegador
--                                junto con el id para que un reintento conserve
--                                el mismo folio; la base valida formato y unicidad)
--        reward_status           available | claimed  (inicia en available)
--        reward_issued_at        cuándo se emitió
--        reward_claimed_at       cuándo se usó
--        reward_claimed_channel  whatsapp | presencial | otro
--      Las respuestas previas quedan sin folio (nadie recibió uno).
--   2. Trigger de inserción: nadie puede insertar un regalo ya usado.
--   3. Solo administradores (innerflow_survey_admins) pueden marcarlo como
--      usado: política RLS de UPDATE + grant limitado a columnas del regalo.
--      Sin SECURITY DEFINER ni service_role.
--   4. El validador de respuestas ya no revalida en UPDATE si answers no cambia
--      (marcar un regalo no debe fallar porque la encuesta esté cerrada).
--
-- Idempotente: puede ejecutarse más de una vez.
-- ============================================================================

begin;

-- 1. Columnas ------------------------------------------------------------------
alter table public.innerflow_survey_responses
  add column if not exists reward_code text,
  add column if not exists reward_status text not null default 'available',
  add column if not exists reward_issued_at timestamptz not null default now(),
  add column if not exists reward_claimed_at timestamptz,
  add column if not exists reward_claimed_channel text;

do $$
declare
  t regclass := 'public.innerflow_survey_responses'::regclass;
begin
  if not exists (select 1 from pg_constraint where conrelid = t and conname = 'innerflow_survey_responses_reward_code_key') then
    alter table public.innerflow_survey_responses
      add constraint innerflow_survey_responses_reward_code_key unique (reward_code);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = t and conname = 'innerflow_survey_responses_reward_code_format') then
    alter table public.innerflow_survey_responses
      add constraint innerflow_survey_responses_reward_code_format
      check (reward_code is null or reward_code ~ '^IF-ENC-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}$');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = t and conname = 'innerflow_survey_responses_reward_status_check') then
    alter table public.innerflow_survey_responses
      add constraint innerflow_survey_responses_reward_status_check
      check (reward_status in ('available', 'claimed'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = t and conname = 'innerflow_survey_responses_reward_channel_check') then
    alter table public.innerflow_survey_responses
      add constraint innerflow_survey_responses_reward_channel_check
      check (reward_claimed_channel is null or reward_claimed_channel in ('whatsapp', 'presencial', 'otro'));
  end if;
  -- Coherencia: usado ⇔ con fecha de uso.
  if not exists (select 1 from pg_constraint where conrelid = t and conname = 'innerflow_survey_responses_reward_claim_coherent') then
    alter table public.innerflow_survey_responses
      add constraint innerflow_survey_responses_reward_claim_coherent
      check ((reward_status = 'claimed') = (reward_claimed_at is not null));
  end if;
end $$;

-- 2. Estado inicial forzado y sellado de fechas ---------------------------------
create or replace function public.innerflow_survey_reward_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.reward_status := 'available';
    new.reward_issued_at := now();
    new.reward_claimed_at := null;
    new.reward_claimed_channel := null;
    return new;
  end if;

  -- UPDATE: el folio y su emisión son inmutables.
  new.reward_code := old.reward_code;
  new.reward_issued_at := old.reward_issued_at;
  if new.reward_status = 'claimed' then
    if new.reward_code is null then
      raise exception 'innerflow: esta respuesta no tiene folio' using errcode = '23514';
    end if;
    new.reward_claimed_at := coalesce(case when old.reward_status = 'claimed' then old.reward_claimed_at end, now());
    new.reward_claimed_channel := coalesce(new.reward_claimed_channel, 'whatsapp');
  else
    new.reward_claimed_at := null;
    new.reward_claimed_channel := null;
  end if;
  return new;
end;
$$;

drop trigger if exists innerflow_survey_reward_guard on public.innerflow_survey_responses;
create trigger innerflow_survey_reward_guard
  before insert or update on public.innerflow_survey_responses
  for each row execute function public.innerflow_survey_reward_guard();

-- 3. Permisos -------------------------------------------------------------------
-- Participantes (anon) solo pueden proponer el folio al insertar.
grant insert (reward_code) on public.innerflow_survey_responses to anon, authenticated;
grant select (reward_code, reward_status, reward_issued_at, reward_claimed_at, reward_claimed_channel)
  on public.innerflow_survey_responses to authenticated;
-- Administradores: actualizar únicamente el estado del regalo.
grant update (reward_status, reward_claimed_channel) on public.innerflow_survey_responses to authenticated;

drop policy if exists innerflow_survey_responses_reward_admin_update on public.innerflow_survey_responses;
create policy innerflow_survey_responses_reward_admin_update
  on public.innerflow_survey_responses
  for update
  to authenticated
  using (exists (select 1 from public.innerflow_survey_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.innerflow_survey_admins a where a.user_id = (select auth.uid())));

-- 4. El validador no revalida respuestas en UPDATE de columnas del regalo --------
do $migration$
declare
  rettype text;
begin
  select p.prorettype::regtype::text into rettype
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and p.proname = 'innerflow_validate_survey_response'
   limit 1;

  if rettype = 'trigger' then
    execute $f$
      create or replace function public.innerflow_validate_survey_response()
      returns trigger
      language plpgsql
      security invoker
      set search_path = ''
      as $body$
      declare
        s_questions jsonb;
        s_active    boolean;
      begin
        if tg_op = 'UPDATE' and new.answers is not distinct from old.answers
           and new.survey_id is not distinct from old.survey_id then
          return new;
        end if;
        select s.questions, s.active into s_questions, s_active
          from public.innerflow_surveys s
         where s.id = new.survey_id;
        if not found or not s_active then
          raise exception 'innerflow: survey not accepting responses' using errcode = '23514';
        end if;
        if not public.innerflow_validate_answers(s_questions, new.answers) then
          raise exception 'innerflow: invalid survey response' using errcode = '23514';
        end if;
        return new;
      end;
      $body$
    $f$;
  end if;
  -- Variante booleana: vive en la política de INSERT y no afecta UPDATE.
end;
$migration$;

commit;
