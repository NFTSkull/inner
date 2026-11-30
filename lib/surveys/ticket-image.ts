/**
 * Dibuja el ticket de regalo como PNG 1080×1350 (4:5, ideal para WhatsApp e
 * historias) con Canvas 2D. Sin dependencias: usa las fuentes de la marca ya
 * cargadas por next/font y el logo oficial (/inner.png) teñido en tinta.
 * Solo navegador.
 */
import type { TicketData } from "@/components/surveys/RewardTicket";

const C = {
  crema: "#f1e4d0",
  papel: "#fbf8f2",
  lima: "#c7d2ab",
  tierra: "#695537",
  tinta: "#4b3a24",
  tintaSuave: "#5c4a34",
  bosque: "#3a5659",
  salvia: "#76805d",
};

const W = 1080;
const H = 1350;

function family(className: string | null): string {
  const el = document.createElement("span");
  if (className) el.className = className;
  el.style.position = "absolute";
  el.style.visibility = "hidden";
  document.body.appendChild(el);
  const f = getComputedStyle(el).fontFamily;
  el.remove();
  return f;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Logo negro → color de marca, con composición source-in (funciona en Safari). */
function tinted(img: HTMLImageElement, color: string, h: number) {
  const w = Math.round((img.width / img.height) * h);
  const c = document.createElement("canvas");
  c.width = w * 2;
  c.height = h * 2;
  const x = c.getContext("2d")!;
  x.drawImage(img, 0, 0, c.width, c.height);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  return { canvas: c, w, h };
}

/** Texto con espaciado entre letras, sin depender de ctx.letterSpacing. */
function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number, align: "left" | "right" = "left") {
  const chars = [...text];
  const width = chars.reduce((a, ch) => a + ctx.measureText(ch).width, 0) + spacing * (chars.length - 1);
  let cx = align === "right" ? x - width : x;
  ctx.textAlign = "left";
  for (const ch of chars) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(/\s+/);
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderTicketPng(t: TicketData): Promise<Blob> {
  const jost = family(null);
  const shantell = family("firma-trazo");
  await Promise.all([
    document.fonts.load(`300 40px ${jost}`),
    document.fonts.load(`400 40px ${jost}`),
    document.fonts.load(`600 100px ${shantell}`),
  ]).catch(() => undefined);
  const logo = await loadImage("/inner.png");

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "alphabetic";

  // Fondo: crema con un velo de luz arriba y un toque lima abajo.
  ctx.fillStyle = C.crema;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 120, 40, W / 2, 120, 900);
  glow.addColorStop(0, "rgba(251,248,242,0.95)");
  glow.addColorStop(1, "rgba(251,248,242,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const lima = ctx.createRadialGradient(W, H, 40, W, H, 700);
  lima.addColorStop(0, "rgba(199,210,171,0.55)");
  lima.addColorStop(1, "rgba(199,210,171,0)");
  ctx.fillStyle = lima;
  ctx.fillRect(0, 0, W, H);

  // Tarjeta.
  const x = 110, y = 140, w = 860, h = 1060, r = 44, cut = 760;
  ctx.save();
  ctx.shadowColor = "rgba(75,58,36,0.14)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = C.papel;
  ctx.fill();
  ctx.restore();

  // Mitad inferior teñida.
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = "rgba(199,210,171,0.18)";
  ctx.fillRect(x, cut, w, h);
  ctx.restore();

  // Muescas de perforación (recortadas con el color del fondo) y punteado.
  ctx.fillStyle = C.crema;
  for (const cx of [x, x + w]) {
    ctx.beginPath();
    ctx.arc(cx, cut, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = "rgba(105,85,55,0.28)";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(x + 50, cut);
  ctx.lineTo(x + w - 50, cut);
  ctx.stroke();
  ctx.restore();

  const left = x + 64;
  const right = x + w - 64;

  // Encabezado.
  const mark = tinted(logo, C.tinta, 120);
  ctx.drawImage(mark.canvas, left - 8, y + 50, mark.w, mark.h);
  ctx.fillStyle = C.bosque;
  ctx.font = `400 24px ${jost}`;
  spaced(ctx, "TICKET DE REGALO", right, y + 104, 5, "right");

  // Título y subtítulo.
  // El título se parte en líneas al ancho de la tarjeta (como en pantalla).
  ctx.fillStyle = C.tierra;
  ctx.font = `600 100px ${shantell}`;
  const titleEnd = wrap(ctx, t.copy.title, left, y + 300, w - 128, 104);
  ctx.fillStyle = C.tintaSuave;
  ctx.font = `300 36px ${jost}`;
  wrap(ctx, `Gracias por completar la encuesta “${t.surveyTitle}”`, left, Math.min(titleEnd + 82, cut - 80), w - 128, 52);

  // Folio.
  ctx.fillStyle = C.tintaSuave;
  ctx.font = `400 24px ${jost}`;
  spaced(ctx, "FOLIO", left, cut + 96, 5);
  ctx.fillStyle = C.bosque;
  ctx.font = `400 84px ${jost}`;
  spaced(ctx, t.code, left, cut + 192, 6);

  // Emisión y vigencia.
  ctx.strokeStyle = "rgba(105,85,55,0.14)";
  ctx.lineWidth = 2;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(left, cut + 236);
  ctx.lineTo(right, cut + 236);
  ctx.stroke();
  ctx.fillStyle = C.tintaSuave;
  ctx.font = `400 22px ${jost}`;
  spaced(ctx, "EMITIDO", left, cut + 290, 5);
  spaced(ctx, t.copy.fine.toUpperCase(), right, cut + 290, 3, "right");
  ctx.fillStyle = C.tinta;
  ctx.font = `300 34px ${jost}`;
  ctx.fillText(t.issuedLabel, left, cut + 336);

  // Leyenda.
  ctx.fillStyle = C.tinta;
  ctx.font = `400 30px ${jost}`;
  wrap(ctx, t.copy.legend, left, cut + 400, w - 128, 42);

  // Pie.
  ctx.fillStyle = C.tintaSuave;
  ctx.font = `300 26px ${jost}`;
  ctx.textAlign = "center";
  ctx.fillText("innerflow.com.mx", W / 2, H - 70);

  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error("toBlob"))), "image/png"));
}

