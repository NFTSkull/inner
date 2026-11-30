# Encuestas privadas Inner Flow

Ruta: `/encuestas/<uuid>` (no enlazar en navegación, header, footer ni sitemap).
Panel: `/encuestas/admin`. Proyecto Supabase: Caja Noble (`vxehpafrsknxkrpkoqah`), solo tablas `innerflow_*`.

## Cómo funciona

- **Una pregunta por pantalla**, con bienvenida, recorrido de 5 capítulos y pantalla de gratitud.
  La gratitud solo aparece cuando la API confirma que la base guardó la respuesta.
- **Borrador** en `sessionStorage` (`innerflow-encuesta:<uuid>`): sobrevive a recargas, muere con la
  pestaña, se borra al enviar. Nunca `localStorage` (son datos de bienestar emocional).
- **Idempotencia**: cada recorrido tiene un `responseId` (UUID) estable; reintentar no duplica (23505 = éxito).
- **Sin rastreo**: el pixel de OpenAI Ads no arranca en `/encuestas*`; si se llega por navegación
  client-side con el pixel cargado, `SinRastreo` fuerza una carga limpia. Preloader y Lenis se desactivan aquí.
- **Cabeceras**: noindex/nofollow/noarchive, `no-referrer`, `no-store` (next.config.ts + metadata).
- El UUID de una encuesta activa es el enlace de acceso; no es autenticación individual y puede reenviarse.

## Fuente de verdad

| Pieza | Archivo |
| --- | --- |
| Definición versionada (18 preguntas, copy) | `lib/surveys/definitions/tu-experiencia-importa.v1.json` |
| Reglas (UI + API + panel) | `lib/surveys/schema.ts` |
| Reglas en base (espejo) | `supabase/migrations/20261130180000_innerflow_survey_v2.sql` |
| Carga reproducible | `node scripts/generar-seed-encuesta.mjs > supabase/seed/tu-experiencia-importa.v1.sql` |
| Pruebas | `scripts/test-encuestas.mjs` (en `npm test`) |

Supabase es la fuente que leen el formulario y el panel; el JSON solo alimenta el seed.

### Tipos de pregunta

```jsonc
{ "id": "q02", "chapter": "Tu recorrido", "label": "…", "type": "multi", "required": true,
  "options": ["…", "Otro."], "otherOption": "Otro.", "exclusiveOptions": ["…"] }
```

`text`, `textarea` (`maxLength`, por defecto 2000), `rating` (1–5, `scaleLabels` con 5 textos),
`choice` (string; con `otherOption` → `{selected, other?}`), `multi` (`{selected: string[], other?}`).
El texto de “Otro” es obligatorio si Otro está elegido y se descarta si no. Las formas v1 siguen válidas.

`settings` (jsonb) guarda: `eyebrow`, `accent`, `highlights`, `thanks {title, paragraphs, signoff, signature}`
y `gift {enabled, title, body, href (https), cta}`.

## Activación (en este orden)

1. **Aplicar la migración** `supabase/migrations/20261130180000_innerflow_survey_v2.sql` en Caja Noble
   (SQL Editor o CLI). Es idempotente y conserva la firma actual de
   `innerflow_validate_survey_response` (trigger o booleana). Si encuentra otra firma, se detiene.
   ⚠️ Antes de integrar el código a `main`: el código nuevo lee la columna `settings`.
2. **Aplicar el seed** `supabase/seed/tu-experiencia-importa.v1.sql`. Actualiza el borrador
   “Encuesta Inner Flow” solo si no tiene respuestas; si las tiene, crea una encuesta nueva. Queda cerrada.
3. Si existe un `CHECK` antiguo sobre `innerflow_surveys.questions` que solo admita los tipos v1,
   el seed fallará al insertar `multi`: ajustarlo para incluir `multi` (no se modifica a ciegas).
4. **Administrador**: el propietario confirma el correo. Crear el usuario en Supabase Auth
   (Dashboard → Authentication → Add user → “Send invite”, para que la persona defina su contraseña)
   y autorizarlo: `insert into public.innerflow_survey_admins (user_id) values ('<uuid del usuario>');`
   No reutilizar cuentas de Caja Noble sin confirmación. Nunca escribir contraseñas en código ni commits.
5. **QA en producción** con la encuesta cerrada: el panel debe mostrar 18 preguntas y 0 respuestas.
6. **Regalo**: definir cómo se entrega la meditación gratuita. Hasta entonces `gift.enabled = false`.
   Si se recopila contacto, que sea opcional, con finalidad clara, consentimiento específico, sin vincularlo
   a las respuestas y sin uso de marketing. No agregar una pregunta 19 obligatoria.
7. **Abrir**: `update public.innerflow_surveys set active = true where id = '<uuid>';` y copiar el enlace
   desde el panel. Para cerrar: `active = false`.

## QA local reproducible

Se probó con un Postgres 17 aislado que imita roles (`anon`, `authenticated`), RLS y cabeceras de
PostgREST, en las dos variantes posibles del validador original (trigger y booleana): migración y seed
dos veces, 19 casos de validación, encuesta cerrada, lectura anónima / no autorizada / autorizada,
y re-seed con respuestas (crea versión nueva y conserva historial).

## Reglas

- No editar `questions` tras recibir respuestas: crear otra versión (`*.v2.json` + seed).
- No usar `service_role`. Toda lectura del panel viaja con el JWT del administrador y RLS.
- Sesión del panel HTTP-only, `SameSite=Strict`, hasta 30 minutos; autorización comprobada en cada petición.
- Exportación CSV completa (todas las páginas) en `/encuestas/admin/export?survey=<uuid>`, solo administradores,
  con celdas neutralizadas contra fórmulas.
- Los administradores de la infraestructura Supabase conservan acceso privilegiado al proyecto; para
  exclusividad absoluta, usar un proyecto independiente.
