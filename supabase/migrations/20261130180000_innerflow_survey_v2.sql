-- ============================================================================
-- Inner Flow · Encuestas privadas v2
-- Proyecto Supabase: Caja Noble (vxehpafrsknxkrpkoqah)
--
-- Alcance: SOLO objetos innerflow_*. No toca ninguna tabla de Caja Noble.
--
--   1. innerflow_surveys.settings (jsonb): copy de bienvenida/gratitud y
--      la sección de regalo (desactivada por defecto).
--   2. innerflow_validate_answers(questions, answers): reglas v2
--      (selección múltiple, Otro, opciones excluyentes, escala con
--      etiquetas, límites de texto) manteniendo las formas v1
--      (text, textarea, rating, choice como string).
--   3. innerflow_validate_survey_response: se reemplaza conservando su
--      firma actual, sea función de trigger o booleana (survey_id, answers).
--
-- Reglas espejo de lib/surveys/schema.ts. Si cambias una, cambia la otra.
-- Idempotente: puede ejecutarse más de una vez.
-- ============================================================================

begin;

-- 1. Settings -----------------------------------------------------------------
alter table public.innerflow_surveys
  add column if not exists settings jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.innerflow_surveys'::regclass
      and conname = 'innerflow_surveys_settings_object'
  ) then
    alter table public.innerflow_surveys
      add constraint innerflow_surveys_settings_object
      check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 20000);
  end if;
end $$;

-- La lectura pública de la encuesta activa (por token) necesita settings.
-- Si los grants son por columna, se añade la nueva; si son de tabla, es inocuo.
grant select (settings) on public.innerflow_surveys to anon, authenticated;

-- 2. Validador de respuestas v2 ----------------------------------------------
create or replace function public.innerflow_validate_answers(p_questions jsonb, p_answers jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  q          jsonb;
  v          jsonb;
  qid        text;
  qtype      text;
  req        boolean;
  opts       jsonb;
  other_opt  text;
  excl       jsonb;
  sel        jsonb;
  n          int;
  lim        int;
  has_other  boolean;
  other_val  jsonb;
begin
  if p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or p_answers is null or jsonb_typeof(p_answers) <> 'object'
     or octet_length(p_answers::text) > 64000 then
    return false;
  end if;

  -- Ninguna clave fuera de la definición.
  if exists (
    select 1 from jsonb_object_keys(p_answers) k
    where not exists (select 1 from jsonb_array_elements(p_questions) e where e->>'id' = k)
  ) then
    return false;
  end if;

  for q in select value from jsonb_array_elements(p_questions) loop
    qid       := q->>'id';
    qtype     := q->>'type';
    req       := coalesce((q->>'required')::boolean, false);
    opts      := coalesce(q->'options', '[]'::jsonb);
    other_opt := q->>'otherOption';
    excl      := coalesce(q->'exclusiveOptions', '[]'::jsonb);
    v         := p_answers->qid;

    if v is null or jsonb_typeof(v) = 'null' then
      if req then return false; end if;
      continue;
    end if;

    if qtype = 'rating' then
      if jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric not in (1, 2, 3, 4, 5) then
        return false;
      end if;

    elsif qtype in ('text', 'textarea') then
      lim := least(coalesce((q->>'maxLength')::int, 2000), 4000);
      if jsonb_typeof(v) <> 'string' or char_length(v #>> '{}') > lim then return false; end if;
      if btrim(v #>> '{}') = '' then return false; end if;

    elsif qtype = 'choice' and other_opt is null then
      -- Forma v1: string.
      if jsonb_typeof(v) <> 'string' or not (opts ? (v #>> '{}')) then return false; end if;

    elsif qtype in ('choice', 'multi') then
      if jsonb_typeof(v) <> 'object' then return false; end if;
      if exists (select 1 from jsonb_object_keys(v) k where k not in ('selected', 'other')) then
        return false;
      end if;

      if qtype = 'choice' then
        if jsonb_typeof(v->'selected') is distinct from 'string' or not (opts ? (v->>'selected')) then
          return false;
        end if;
        has_other := (v->>'selected') = other_opt;
      else
        sel := v->'selected';
        if jsonb_typeof(sel) is distinct from 'array' then return false; end if;
        n := jsonb_array_length(sel);
        if n = 0 or n > jsonb_array_length(opts) then return false; end if;
        if exists (
          select 1 from jsonb_array_elements(sel) s
          where jsonb_typeof(s) <> 'string' or not (opts ? (s #>> '{}'))
        ) then
          return false;
        end if;
        if (select count(distinct s) from jsonb_array_elements_text(sel) s) <> n then return false; end if;
        if n > 1 and exists (select 1 from jsonb_array_elements_text(sel) s where excl ? s) then
          return false;
        end if;
        has_other := other_opt is not null and sel ? other_opt;
      end if;

      -- “Otro”: texto obligatorio si se eligió, prohibido si no.
      other_val := v->'other';
      if has_other then
        if other_val is null or jsonb_typeof(other_val) <> 'string'
           or btrim(other_val #>> '{}') = '' or char_length(other_val #>> '{}') > 500 then
          return false;
        end if;
      elsif other_val is not null then
        return false;
      end if;

    else
      return false;
    end if;
  end loop;

  return true;
end;
$$;

comment on function public.innerflow_validate_answers(jsonb, jsonb) is
  'Inner Flow: valida respuestas de encuesta (v1 + v2: multi, Otro, excluyentes). Espejo de lib/surveys/schema.ts.';

-- 3. innerflow_validate_survey_response, conservando su firma ----------------
do $migration$
declare
  fn          record;
  arg_types   text[];
  args        text;
  survey_pos  int;
  answers_pos int;
begin
  select p.oid, p.prorettype::regtype::text as rettype,
         pg_get_function_identity_arguments(p.oid) as identity,
         array(select format_type(t, null) from unnest(p.proargtypes) t) as types
    into fn
    from pg_proc p
    join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and p.proname = 'innerflow_validate_survey_response'
   limit 1;

  if not found or fn.rettype = 'trigger' then
    -- Función de trigger (o inexistente): valida en cada INSERT.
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

    if not exists (
      select 1 from pg_trigger t
      join pg_proc p on p.oid = t.tgfoid
      where t.tgrelid = 'public.innerflow_survey_responses'::regclass
        and p.proname = 'innerflow_validate_survey_response'
        and not t.tgisinternal
    ) then
      execute 'create trigger innerflow_validate_survey_response
               before insert or update on public.innerflow_survey_responses
               for each row execute function public.innerflow_validate_survey_response()';
    end if;

  elsif fn.rettype = 'boolean' then
    arg_types := fn.types;
    survey_pos  := array_position(arg_types, 'uuid');
    answers_pos := array_position(arg_types, 'jsonb');
    if array_length(arg_types, 1) <> 2 or survey_pos is null or answers_pos is null then
      raise exception 'innerflow: firma inesperada innerflow_validate_survey_response(%). Revisión manual requerida.', fn.identity;
    end if;
    args := fn.identity;
    -- Misma firma y mismos nombres: los CHECK/policies que la usan siguen funcionando.
    execute format($f$
      create or replace function public.innerflow_validate_survey_response(%s)
      returns boolean
      language sql
      stable
      security invoker
      set search_path = ''
      as $body$
        select coalesce((
          select s.active and public.innerflow_validate_answers(s.questions, $%s)
            from public.innerflow_surveys s
           where s.id = $%s
        ), false)
      $body$
    $f$, args, answers_pos, survey_pos);
  else
    raise exception 'innerflow: innerflow_validate_survey_response devuelve %, se esperaba trigger o boolean. Revisión manual requerida.', fn.rettype;
  end if;
end;
$migration$;

-- El helper puro solo valida los JSON que recibe; no consulta datos.
-- El trigger conserva SECURITY INVOKER y, por tanto, las políticas RLS originales.
revoke all on function public.innerflow_validate_answers(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.innerflow_validate_answers(jsonb, jsonb) to anon, authenticated;
-- Alinear límites de la base existente con LIMITS del esquema v2.
alter table public.innerflow_survey_responses drop constraint if exists innerflow_survey_responses_answers_check;
alter table public.innerflow_survey_responses add constraint innerflow_survey_responses_answers_check
  check (jsonb_typeof(answers) = 'object' and octet_length(answers::text) <= 64000);
alter table public.innerflow_surveys drop constraint if exists innerflow_surveys_questions_check;
alter table public.innerflow_surveys add constraint innerflow_surveys_questions_check
  check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) <= 60);

commit;
