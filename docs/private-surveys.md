# Encuestas privadas Inner Flow
Ruta: /encuestas/<uuid> (no enlazar en navegación ni sitemap).
Proyecto Supabase Caja Noble. Tablas public.innerflow_surveys e innerflow_survey_responses.
El UUID de una encuesta activa es el enlace de acceso. No es autenticación individual: quien lo reciba puede reenviarlo. Desactivar active cierra la encuesta.
Preguntas JSON: [{"id":"q1","label":"Pregunta","type":"rating","required":true}]. Tipos text, textarea, rating (1–5), choice (options: string[]). No activar sin contenido confirmado.
Respuestas: acceder por Supabase Table Editor con una cuenta autorizada del proyecto. No hay lectura para anon ni authenticated. No se usa service_role. Los administradores de Caja Noble también tienen acceso al proyecto; para exclusividad absoluta, usar proyecto independiente.
No editar questions tras recibir respuestas; crear otra encuesta.
Variables de entorno server-side: INNERFLOW_SURVEY_SUPABASE_URL y INNERFLOW_SURVEY_SUPABASE_PUBLISHABLE_KEY.
No incluir información sensible innecesaria, ni rastreo publicitario en rutas de encuesta.

Panel: /encuestas/admin. Usa Supabase Auth (correo y contraseña, sin registro público) y una lista explícita de UUID en public.innerflow_survey_admins. No hay administradores iniciales. Autorizar únicamente al usuario confirmado por el propietario; no reutilizar cuentas de Caja Noble sin confirmación. Sesión HTTP-only de hasta 30 minutos, RLS en cada consulta. El panel muestra 50 respuestas por página. Los administradores de la infraestructura Supabase conservan acceso privilegiado.
