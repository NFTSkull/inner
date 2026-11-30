/**
 * Pruebas del módulo de encuestas: esquema, validación, progreso,
 * agregados y CSV. Transpila los .ts con el TypeScript del proyecto
 * (sin dependencias nuevas) y los importa como módulos.
 */
import assert from "node:assert/strict";
import { describe, it, before } from "node:test";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MODULES = ["schema", "progress", "analytics", "csv", "reward"];
let S, P, A, C, R, def, survey;

before(async () => {
  const out = mkdtempSync(join(tmpdir(), "innerflow-encuestas-"));
  for (const m of MODULES) {
    const src = readFileSync(join(root, "lib/surveys", m + ".ts"), "utf8");
    const js = ts
      .transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
      .outputText.replace(/from "\.\/(\w+)"/g, 'from "./$1.mjs"');
    writeFileSync(join(out, m + ".mjs"), js);
  }
  [S, P, A, C, R] = await Promise.all(MODULES.map(m => import(pathToFileURL(join(out, m + ".mjs")).href)));
  rmSync(out, { recursive: true, force: true });
  def = JSON.parse(readFileSync(join(root, "lib/surveys/definitions/tu-experiencia-importa.v1.json"), "utf8"));
  survey = S.parseSurvey({ id: "11111111-2222-4333-8444-555555555555", ...def });
});

function validAnswers() {
  const a = {};
  for (const q of def.questions) {
    if (!q.required) continue;
    if (q.type === "choice") a[q.id] = q.options[0];
    else if (q.type === "multi") a[q.id] = { selected: [q.options[1], q.options[0]] };
    else if (q.type === "rating") a[q.id] = 4;
    else a[q.id] = "  Respuesta  ";
  }
  return a;
}

describe("definición Tu experiencia importa", () => {
  it("tiene 18 preguntas con IDs estables q01–q18", () => {
    assert.ok(survey, "la definición pasa parseSurvey");
    assert.equal(survey.questions.length, 18);
    assert.deepEqual(survey.questions.map(q => q.id), Array.from({ length: 18 }, (_, i) => "q" + String(i + 1).padStart(2, "0")));
  });

  it("solo q18 es opcional", () => {
    assert.deepEqual(survey.questions.filter(q => !q.required).map(q => q.id), ["q18"]);
  });

  it("tipos según el brief (7 y 10 múltiples)", () => {
    const types = Object.fromEntries(survey.questions.map(q => [q.id, q.type]));
    for (const id of ["q01", "q11", "q12", "q13", "q14", "q15"]) assert.equal(types[id], "choice", id);
    for (const id of ["q02", "q03", "q05", "q07", "q09", "q10", "q16"]) assert.equal(types[id], "multi", id);
    for (const id of ["q06", "q08", "q17", "q18"]) assert.equal(types[id], "textarea", id);
    assert.equal(types.q04, "rating");
  });

  it("número exacto de opciones por pregunta", () => {
    const counts = Object.fromEntries(survey.questions.filter(q => q.options).map(q => [q.id, q.options.length]));
    assert.deepEqual(counts, { q01: 4, q02: 8, q03: 8, q05: 13, q07: 8, q09: 15, q10: 12, q11: 5, q12: 4, q13: 4, q14: 3, q15: 3, q16: 8 });
  });

  it("escala con las cinco descripciones exactas", () => {
    assert.deepEqual(survey.questions[3].scaleLabels, ["No fue lo que esperaba.", "Podría mejorar bastante.", "Fue una buena experiencia.", "Me gustó mucho.", "Superó mis expectativas."]);
  });

  it("cinco capítulos en orden", () => {
    const p = P.computeProgress(survey.questions, {}, 0);
    assert.deepEqual(p.chapters, ["Tu recorrido", "Lo que más valoras", "Lo que te gustaría encontrar", "Tu ritmo ideal", "Mirando hacia adelante"]);
  });

  it("q07 tiene la opción excluyente", () => {
    assert.deepEqual(survey.questions[6].exclusiveOptions, ["No he notado algún cambio en particular."]);
  });

  it("el regalo está activo con el copy del ticket", () => {
    assert.equal(survey.settings.reward.enabled, true);
    assert.equal(survey.settings.reward.headline, "Gracias por compartir tu experiencia");
    assert.equal(survey.settings.reward.title, "Meditación gratis");
    assert.equal(survey.settings.reward.fine, "Válido por una sola vez");
  });
});

describe("parseSurvey", () => {
  it("acepta definiciones v1", () => {
    const v1 = S.parseSurvey({ id: "11111111-2222-4333-8444-555555555555", title: "t", description: "", questions: [{ id: "q1", label: "L", type: "rating", required: true }, { id: "q2", label: "C", type: "choice", options: ["a", "b"] }] });
    assert.ok(v1);
    assert.equal(v1.settings.reward.enabled, true, "sin settings, el regalo usa el copy por defecto");
  });
  it("rechaza otherOption fuera de options y excluyentes en choice", () => {
    const base = { id: "11111111-2222-4333-8444-555555555555", title: "t", description: "" };
    assert.equal(S.parseSurvey({ ...base, questions: [{ id: "a", label: "L", type: "multi", options: ["x", "y"], otherOption: "z" }] }), null);
    assert.equal(S.parseSurvey({ ...base, questions: [{ id: "a", label: "L", type: "choice", options: ["x", "y"], exclusiveOptions: ["x"] }] }), null);
    assert.equal(S.parseSurvey({ ...base, questions: [{ id: "__proto__", label: "L", type: "text" }] }), null);
  });
  it("el regalo solo se apaga con enabled: false explícito", () => {
    const base = { id: "11111111-2222-4333-8444-555555555555", title: "t", description: "", questions: [{ id: "a", label: "L", type: "text" }] };
    assert.equal(S.parseSurvey({ ...base, settings: { reward: { enabled: false } } }).settings.reward.enabled, false);
    assert.equal(S.parseSurvey({ ...base, settings: { reward: { title: 42 } } }).settings.reward.title, undefined);
  });
});

describe("validateAnswers", () => {
  it("acepta respuestas completas sin q18 y normaliza", () => {
    const r = S.validateAnswers(survey, validAnswers());
    assert.ok(r);
    assert.equal(r.q06, "Respuesta");
    assert.deepEqual(r.q02.selected, [def.questions[1].options[0], def.questions[1].options[1]], "orden canónico");
    assert.equal(r.q18, undefined);
  });
  it("Otro exige texto y lo guarda", () => {
    assert.equal(S.validateAnswers(survey, { ...validAnswers(), q02: { selected: ["Otro."] } }), null);
    assert.equal(S.validateAnswers(survey, { ...validAnswers(), q02: { selected: ["Otro."], other: "  " } }), null);
    const r = S.validateAnswers(survey, { ...validAnswers(), q02: { selected: ["Otro."], other: " Por curiosidad " } });
    assert.deepEqual(r.q02, { selected: ["Otro."], other: "Por curiosidad" });
  });
  it("descarta el texto de Otro si Otro no está elegido", () => {
    const r = S.validateAnswers(survey, { ...validAnswers(), q03: { selected: ["Conexión espiritual."], other: "residuo" } });
    assert.deepEqual(r.q03, { selected: ["Conexión espiritual."] });
  });
  it("opción excluyente no se combina", () => {
    const none = "No he notado algún cambio en particular.";
    assert.ok(S.validateAnswers(survey, { ...validAnswers(), q07: { selected: [none] } }));
    assert.equal(S.validateAnswers(survey, { ...validAnswers(), q07: { selected: [none, "Con energía renovada."] } }), null);
  });
  it("rechaza estructuras inválidas", () => {
    const bad = [
      { q04: 0 }, { q04: 5.5 }, { q04: "5" },
      { q05: { selected: ["Yoga."] } }, { q05: { selected: [] } }, { q05: "Las visualizaciones." },
      { q05: { selected: ["Las visualizaciones.", "Las visualizaciones."] } },
      { q14: "Híbrido." }, { q06: "x".repeat(1501) }, { q99: "x" },
      { q02: { selected: ["Otro."], other: "x", extra: 1 } },
    ];
    for (const patch of bad) assert.equal(S.validateAnswers(survey, { ...validAnswers(), ...patch }), null, JSON.stringify(patch).slice(0, 60));
    const missing = validAnswers();
    delete missing.q17;
    assert.equal(S.validateAnswers(survey, missing), null);
    assert.equal(S.validateAnswers(survey, null), null);
    assert.equal(S.validateAnswers(survey, []), null);
  });
  it("questionError da el mensaje amable", () => {
    assert.equal(S.questionError(survey.questions[0], undefined), "Antes de continuar, responde esta pregunta.");
    assert.equal(S.questionError(survey.questions[17], undefined), null);
    assert.match(S.questionError(survey.questions[1], { selected: ["Otro."] }), /Otro/);
  });
});

describe("avance automático", () => {
  it("avanza solo con selección única o escala válida, nunca desde el último paso", () => {
    const qs = survey.questions;
    assert.equal(P.canAutoAdvance(qs[0], "2–3", 0, 17), true);
    assert.equal(P.canAutoAdvance(qs[3], 5, 3, 17), true);
    assert.equal(P.canAutoAdvance(qs[3], 9, 3, 17), false);
    assert.equal(P.canAutoAdvance(qs[1], { selected: [qs[1].options[0]] }, 1, 17), false);
    assert.equal(P.canAutoAdvance(qs[5], "Comentario", 5, 17), false);
    assert.equal(P.canAutoAdvance(qs[0], "1", 17, 17), false);
    assert.equal(P.canAutoAdvance({...qs[0],otherOption:"1"}, {selected:"1",other:"Texto"}, 0,17),false);
  });
  it("al volver a una pregunta respondida el contador no aumenta", () => {
    const p = P.computeProgress(survey.questions, {q01:"2–3"}, 0);
    assert.equal(p.answered,1);
    assert.equal(p.remaining,17);
    assert.equal(P.remainingCopy(p),"Te faltan 17 preguntas.");
  });
});

describe("progreso", () => {
  it("posición deriva del índice y restantes de las respuestas reales", () => {
    const p = P.computeProgress(survey.questions, {}, 3);
    assert.equal(p.position, 4);
    assert.equal(p.remaining, 18);
    assert.equal(P.remainingCopy(p), "Te faltan 18 preguntas.");
    assert.equal(p.chapterIndex, 0);
  });
  it("la barra mide respuestas, no pantallas", () => {
    const p = P.computeProgress(survey.questions, {}, 10);
    assert.equal(p.answered, 0);
    assert.equal(p.ratio, 0);
    assert.equal(p.steps.filter(s => s === "pending").length, 17);
  });
  it("100% en q18 sin contestarla cuando todo lo obligatorio está resuelto", () => {
    const p = P.computeProgress(survey.questions, validAnswers(), 17);
    assert.equal(p.ratio, 1);
    assert.equal(p.requiredPending, 0);
    assert.equal(P.remainingCopy(p), "Esta es la última pregunta.");
  });
  it("distingue opcional omitida", () => {
    const qs = [{ id: "a", label: "A", type: "text" }, { id: "b", label: "B", type: "text", required: true }];
    const p = P.computeProgress(qs, {}, 1);
    assert.deepEqual(p.steps, ["skipped", "current"]);
    assert.equal(p.skipped, 1);
  });
});

describe("agregados y CSV", () => {
  const rows = () => [
    { id: "r1", survey_id: "s", submitted_at: "2026-11-30T10:00:00Z", answers: { ...validAnswers(), q04: 5, q02: { selected: ["Otro."], other: "=HYPERLINK(\"x\")" } } },
    { id: "r2", survey_id: "s", submitted_at: "2026-11-30T11:00:00Z", answers: { ...validAnswers(), q04: 3, q18: 'Dijo "hola"\ny más' } },
  ];
  it("múltiple: porcentaje por participante, puede sumar más de 100", () => {
    const st = A.questionStats(survey.questions[2], rows());
    assert.equal(st.base, 2);
    const sum = st.counts.reduce((a, c) => a + c.pct, 0);
    assert.equal(sum, 200);
  });
  it("escala: promedio y distribución", () => {
    const st = A.questionStats(survey.questions[3], rows());
    assert.equal(st.average, 4);
    assert.deepEqual(st.distribution.map(d => d.count), [0, 0, 1, 0, 1]);
  });
  it("Otro aparece en los cualitativos", () => {
    const st = A.questionStats(survey.questions[1], rows());
    assert.equal(st.others.length, 1);
  });
  it("CSV neutraliza fórmulas y escapa comillas y saltos", () => {
    const csv = C.responsesToCsv(survey.questions, rows());
    assert.ok(csv.startsWith("﻿"));
    assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'), "fórmula neutralizada");
    assert.ok(csv.includes('"Dijo ""hola""\ny más"'));
    const header = csv.slice(1).split("\r\n")[0];
    assert.ok(header.includes("q02 · Otro (texto)"));
    assert.equal(C.csvCell("-1+1"), "\"'-1+1\"");
    assert.equal(C.csvCell("@SUM"), "\"'@SUM\"");
  });
});

describe("folio del regalo", () => {
  const bytes = n => Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256));
  it("formato IF-ENC-XXXXX con alfabeto sin ambigüedades", () => {
    for (let i = 0; i < 500; i++) {
      const code = R.generateRewardCode(bytes);
      assert.match(code, /^IF-ENC-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/);
      assert.ok(R.isRewardCode(code));
      assert.ok(!/[01OIL]/.test(code.slice(7)));
    }
  });
  it("es determinista dado el azar y descarta bytes sesgados", () => {
    // 248+ cae fuera del rango sin sesgo (256 - 256 % 31 = 248) y se descarta.
    let calls = 0;
    const fixed = n => (calls++ === 0 ? Uint8Array.from({ length: n }, (_, i) => (i < 3 ? 250 : i)) : new Uint8Array(n));
    assert.equal(R.generateRewardCode(fixed), "IF-ENC-56789");
  });
  it("rara vez se repite en una muestra grande", () => {
    const seen = new Set(Array.from({ length: 5000 }, () => R.generateRewardCode(bytes)));
    assert.ok(seen.size > 4990);
  });
  it("valida y normaliza lo que se escribe al buscar", () => {
    assert.equal(R.isRewardCode("IF-ENC-7K4P2"), true);
    assert.equal(R.isRewardCode("IF-ENC-7K4P0"), false);
    assert.equal(R.isRewardCode("if-enc-7k4p2"), false);
    assert.equal(R.normalizeRewardCode(" if enc 7k4p2 "), "IF-ENC-7K4P2");
    assert.equal(R.normalizeRewardCode("7k4p2"), "IF-ENC-7K4P2");
  });
  it("mensaje de WhatsApp con el folio", () => {
    assert.equal(R.rewardWhatsappMessage("IF-ENC-7K4P2"), "Hola, completé la encuesta de Inner Flow y quiero reclamar mi meditación gratis. Mi folio es: IF-ENC-7K4P2");
  });
  it("CSV incluye folio y estado solo cuando la base los tiene", () => {
    const row = { id: "r1", survey_id: "s", submitted_at: "2026-12-01T10:00:00Z", answers: {}, reward_code: "IF-ENC-7K4P2", reward_status: "claimed", reward_claimed_at: "2026-12-02T10:00:00Z", reward_claimed_channel: "whatsapp" };
    const withRewards = C.responsesToCsv(survey.questions, [row], true).slice(1).split("\r\n");
    assert.ok(withRewards[0].startsWith('"respuesta_id","fecha_envio_utc","folio_regalo","estado_regalo"'));
    assert.ok(withRewards[1].includes('"IF-ENC-7K4P2","Usado","2026-12-02T10:00:00Z","whatsapp"'));
    assert.ok(!C.responsesToCsv(survey.questions, [row]).includes("folio_regalo"));
  });
});
