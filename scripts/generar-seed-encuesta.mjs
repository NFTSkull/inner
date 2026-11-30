#!/usr/bin/env node
/**
 * Genera el SQL reproducible que carga una definición versionada de
 * encuesta (lib/surveys/definitions/*.json) en public.innerflow_surveys.
 *
 *   node scripts/generar-seed-encuesta.mjs [definicion.json] > supabase/seed/<slug>.sql
 *
 * Reglas del SQL generado:
 *   - Si existe el borrador (“Encuesta Inner Flow” o el mismo título) SIN
 *     respuestas, lo actualiza en sitio.
 *   - Si ya tiene respuestas, NO toca sus preguntas: crea una encuesta nueva
 *     (nuevo UUID) y conserva el historial.
 *   - Si la misma versión ya existe con respuestas, solo sincroniza settings
 *     (copy de bienvenida, gratitud y regalo); nunca toca preguntas ni estado.
 *   - Una encuesta nueva o un borrador siempre quedan cerrados (active = false).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const file = process.argv[2] ?? resolve(root, "lib/surveys/definitions/tu-experiencia-importa.v1.json");
const def = JSON.parse(readFileSync(file, "utf8"));

const ids = def.questions.map(q => q.id);
if (new Set(ids).size !== ids.length) throw new Error("IDs de pregunta duplicados");

const tag = "$innerflow_def$";
const json = v => {
  const s = JSON.stringify(v);
  if (s.includes(tag)) throw new Error("La definición contiene el delimitador SQL");
  return `${tag}${s}${tag}::jsonb`;
};
const text = v => `${tag}${v}${tag}`;
const DRAFT_TITLES = ["Encuesta Inner Flow", def.title];

process.stdout.write(`-- Generado por scripts/generar-seed-encuesta.mjs desde ${file.replace(root + "/", "")}
-- Encuesta: ${def.title} · versión ${def.version} · ${def.questions.length} preguntas
-- Idempotente. No cambia el estado abierta/cerrada de una encuesta existente; una nueva nace cerrada.
begin;

do $seed$
declare
  draft_id uuid;
  draft_responses int := 0;
  v_questions jsonb := ${json(def.questions)};
  v_settings  jsonb := ${json(def.settings ?? {})};
  v_title     text  := ${text(def.title)};
  v_desc      text  := ${text(def.description)};
begin
  select s.id into draft_id
    from public.innerflow_surveys s
   where s.title in (${DRAFT_TITLES.map(text).join(", ")})
   order by (select count(*) from public.innerflow_survey_responses r where r.survey_id = s.id) asc,
            s.created_at asc
   limit 1;

  if draft_id is not null then
    select count(*) into draft_responses from public.innerflow_survey_responses where survey_id = draft_id;
  end if;

  if draft_id is not null and draft_responses = 0 then
    update public.innerflow_surveys
       set title = v_title, description = v_desc, questions = v_questions, settings = v_settings
     where id = draft_id;
    raise notice 'innerflow: borrador % actualizado (sin respuestas previas)', draft_id;
  elsif exists (select 1 from public.innerflow_surveys where questions = v_questions and title = v_title) then
    -- Misma versión ya publicada (con respuestas): solo se actualiza el copy
    -- (settings). Las preguntas y las respuestas no se tocan.
    update public.innerflow_surveys
       set settings = v_settings, description = v_desc
     where questions = v_questions and title = v_title and settings is distinct from v_settings;
    raise notice 'innerflow: versión existente; settings sincronizados, preguntas intactas';
  else
    insert into public.innerflow_surveys (title, description, questions, settings, active)
    values (v_title, v_desc, v_questions, v_settings, false)
    returning id into draft_id;
    raise notice 'innerflow: encuesta nueva % creada (el borrador tenía respuestas o no existía)', draft_id;
  end if;
end;
$seed$;

commit;

-- Verificación:
-- select id, title, active, jsonb_array_length(questions) from public.innerflow_surveys order by created_at;
`);
