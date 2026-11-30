-- Generado por scripts/generar-seed-encuesta.mjs desde lib/surveys/definitions/tu-experiencia-importa.v1.json
-- Encuesta: Tu experiencia importa · versión 1 · 18 preguntas
-- Idempotente. No cambia el estado abierta/cerrada de una encuesta existente; una nueva nace cerrada.
begin;

do $seed$
declare
  draft_id uuid;
  draft_responses int := 0;
  v_questions jsonb := $innerflow_def$[{"id":"q01","chapter":"Tu recorrido","label":"¿A cuántas meditaciones de Inner Flow has asistido?","type":"choice","required":true,"options":["1","2–3","4–6","7 o más"]},{"id":"q02","chapter":"Tu recorrido","label":"¿Qué te motivó inicialmente a asistir a una meditación?","type":"multi","required":true,"options":["Quería aprender a meditar.","Buscaba reducir el estrés o la ansiedad.","Necesitaba un espacio para desconectarme de mi rutina.","Quería trabajar en mi bienestar emocional.","Me interesaba experimentar algo diferente.","Quería conectar conmigo mismo/a.","Me invitaron o acompañé a alguien.","Otro."],"otherOption":"Otro."},{"id":"q03","chapter":"Tu recorrido","label":"¿Qué te gustaría encontrar principalmente en un espacio de meditación?","type":"multi","required":true,"options":["Relajación y descanso mental.","Manejo del estrés y las emociones.","Autoconocimiento y crecimiento personal.","Conexión espiritual.","Mejorar mi concentración y atención.","Aprender herramientas que pueda aplicar en mi vida diaria.","Tener un espacio de conexión y comunidad.","Otro."],"otherOption":"Otro."},{"id":"q04","chapter":"Tu recorrido","label":"En general, ¿cómo describirías tu experiencia en las meditaciones de Inner Flow?","type":"rating","required":true,"scaleLabels":["No fue lo que esperaba.","Podría mejorar bastante.","Fue una buena experiencia.","Me gustó mucho.","Superó mis expectativas."]},{"id":"q05","chapter":"Lo que más valoras","label":"¿Qué es lo que más disfrutas de las sesiones?","type":"multi","required":true,"options":["Los ejercicios de respiración.","Las meditaciones guiadas.","Las visualizaciones.","Las meditaciones de mindfulness o atención plena.","Las prácticas de Vipassana.","El uso de cuencos y sonidos.","Los momentos de silencio.","El movimiento consciente.","La ambientación y el espacio.","La voz y la manera de guiar la sesión.","La sensación de tranquilidad y desconexión.","La energía y el ambiente de comunidad.","Otro."],"otherOption":"Otro."},{"id":"q06","chapter":"Lo que más valoras","label":"¿Hay algo que consideres que definitivamente deberíamos mantener en las sesiones?","type":"textarea","required":true,"maxLength":1500},{"id":"q07","chapter":"Lo que más valoras","label":"¿Cómo te has sentido después de participar en las meditaciones?","type":"multi","required":true,"options":["Más tranquilo/a y relajado/a.","Con mayor claridad mental.","Conectado/a conmigo mismo/a.","Con mayor conciencia de mis emociones.","Con energía renovada.","Con ganas de seguir profundizando en la práctica.","No he notado algún cambio en particular.","Otro."],"otherOption":"Otro.","exclusiveOptions":["No he notado algún cambio en particular."]},{"id":"q08","chapter":"Lo que más valoras","label":"¿Qué aspecto de las meditaciones crees que podríamos mejorar?","type":"textarea","required":true,"maxLength":1500},{"id":"q09","chapter":"Lo que te gustaría encontrar","label":"¿Qué temas te gustaría explorar en futuras meditaciones?","type":"multi","required":true,"options":["Manejo del estrés y la ansiedad.","Regulación emocional.","Autoconocimiento.","Autoestima y amor propio.","Soltar, cerrar ciclos y dejar ir.","Gratitud y apreciación.","Propósito y dirección de vida.","Límites personales y relaciones.","Conexión con el cuerpo.","Descanso profundo y calidad del sueño.","Presencia y vivir en el momento.","Confianza y seguridad personal.","Aceptación y compasión.","Espiritualidad y conexión interior.","Otro."],"otherOption":"Otro."},{"id":"q10","chapter":"Lo que te gustaría encontrar","label":"¿Qué tipo de experiencias te gustaría que integráramos a las sesiones?","type":"multi","required":true,"options":["Meditaciones guiadas con una intención específica.","Ejercicios de respiración (pranayama).","Visualizaciones guiadas.","Meditaciones con cuencos y otros instrumentos.","Mindfulness y atención plena.","Movimiento consciente.","Ejercicios de escritura y reflexión (journaling).","Pequeñas explicaciones o aprendizajes sobre meditación y bienestar.","Espacios de reflexión y conexión grupal.","Sesiones de silencio y contemplación.","Me gustaría mantener una combinación de diferentes prácticas.","Otro."],"otherOption":"Otro."},{"id":"q11","chapter":"Lo que te gustaría encontrar","label":"¿Te gustaría que cada meditación tuviera una temática o intención diferente, que se desarrollara durante la sesión?","type":"choice","required":true,"options":["Sí, me encantaría.","Sí, siempre que las sesiones sigan siendo variadas.","Prefiero meditaciones libres, sin una temática específica.","Me es indiferente.","No estoy seguro/a."]},{"id":"q12","chapter":"Tu ritmo ideal","label":"¿Qué duración te resulta ideal para una sesión de meditación?","type":"choice","required":true,"options":["30 minutos.","45-50 minutos.","60 minutos.","Más de 60 minutos."]},{"id":"q13","chapter":"Tu ritmo ideal","label":"¿Con qué frecuencia te gustaría asistir a meditaciones?","type":"choice","required":true,"options":["Una vez por semana.","Dos veces por semana.","Cada quince días.","Una vez al mes."]},{"id":"q14","chapter":"Tu ritmo ideal","label":"¿Qué modalidad prefieres?","type":"choice","required":true,"options":["Presencial.","En línea.","Ambas."]},{"id":"q15","chapter":"Tu ritmo ideal","label":"¿En qué horario te resulta más fácil asistir?","type":"choice","required":true,"options":["Entre semana por la noche.","Sábados por la mañana.","Domingos por la mañana."]},{"id":"q16","chapter":"Tu ritmo ideal","label":"¿Qué te motivaría a asistir con mayor frecuencia?","type":"multi","required":true,"options":["Tener un calendario mensual de temáticas.","Contar con horarios y fechas más constantes.","Tener sesiones enfocadas en necesidades específicas.","Tener una comunidad con la que pueda compartir la práctica.","Contar con grabaciones para practicar desde casa.","Tener programas o recorridos de varias sesiones.","Tener mayor variedad de experiencias.","Otro."],"otherOption":"Otro."},{"id":"q17","chapter":"Mirando hacia adelante","label":"Si pudieras cambiar, agregar o mejorar una sola cosa de las meditaciones de Inner Flow, ¿qué sería?","type":"textarea","required":true,"maxLength":1500},{"id":"q18","chapter":"Mirando hacia adelante","label":"¿Hay algo más que te gustaría compartir conmigo sobre tu experiencia o sobre lo que te gustaría encontrar en este espacio?","type":"textarea","required":false,"maxLength":2000}]$innerflow_def$::jsonb;
  v_settings  jsonb := $innerflow_def${"eyebrow":"Encuesta privada","accent":"Un momento para escucharte.","highlights":["A tu propio ritmo","Respuestas privadas"],"thanks":{"title":"Gracias por ser parte de esto.","paragraphs":["Gracias por regalarme unos minutos de tu tiempo y compartir tu experiencia conmigo.","Todo lo que me contaste me ayudará a seguir construyendo un espacio de meditación más significativo, consciente y alineado con lo que necesitas.","Gracias por acompañarme en esta nueva etapa de Inner Flow.","Como agradecimiento por tu tiempo, recibirás una meditación gratuita. 🤍"],"signoff":"Con cariño,","signature":"Analú."},"reward":{"enabled":true,"headline":"Gracias por compartir tu experiencia","body":"Tu respuesta ya fue recibida. Como agradecimiento, tienes una meditación gratuita de Inner Flow.","note":"Guarda tu ticket o envíalo por WhatsApp cuando quieras usarlo. Tu folio es único y nos ayudará a identificar tu regalo.","title":"Meditación gratis","legend":"Presenta este ticket por WhatsApp para reservar tu regalo","fine":"Válido por una sola vez"}}$innerflow_def$::jsonb;
  v_title     text  := $innerflow_def$Tu experiencia importa$innerflow_def$;
  v_desc      text  := $innerflow_def$Estoy trabajando en una nueva etapa para el espacio de meditaciones y quiero que su evolución también tome en cuenta a las personas que han formado parte de él.

Me interesa saber qué disfrutas, qué te ha aportado, qué podríamos mejorar y qué te gustaría encontrar en futuras sesiones.

No hay respuestas correctas o incorrectas. Me encantaría que contestaras con toda honestidad; tu opinión me ayudará muchísimo a crear experiencias cada vez más significativas y alineadas con lo que necesitas.

Como agradecimiento por regalarme unos minutos de tu tiempo, recibirás una meditación gratuita. 🤍$innerflow_def$;
begin
  select s.id into draft_id
    from public.innerflow_surveys s
   where s.title in ($innerflow_def$Encuesta Inner Flow$innerflow_def$, $innerflow_def$Tu experiencia importa$innerflow_def$)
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
