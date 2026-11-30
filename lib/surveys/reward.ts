/**
 * Folio del regalo por completar una encuesta: IF-ENC-XXXXX.
 *
 * - Alfabeto sin caracteres ambiguos (sin 0/O, 1/I/L): fácil de dictar por
 *   WhatsApp o en persona. 31^5 ≈ 28.6 millones de combinaciones.
 * - Se genera en el navegador junto con el responseId y viaja en el borrador:
 *   un reintento del mismo envío conserva el mismo folio (idempotencia).
 * - La base garantiza unicidad y formato (supabase/migrations/*_reward.sql).
 */

export const REWARD_PREFIX = "IF-ENC-";
export const REWARD_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const REWARD_LENGTH = 5;
export const REWARD_PATTERN = /^IF-ENC-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/;

export type RewardStatus = "available" | "claimed";
export const REWARD_CHANNELS = ["whatsapp", "presencial", "otro"] as const;
export type RewardChannel = (typeof REWARD_CHANNELS)[number];

/** Folio aleatorio con muestreo por rechazo (sin sesgo de módulo). */
export function generateRewardCode(randomBytes: (n: number) => Uint8Array): string {
  const limit = 256 - (256 % REWARD_ALPHABET.length);
  let out = "";
  while (out.length < REWARD_LENGTH) {
    for (const b of randomBytes(REWARD_LENGTH * 2)) {
      if (b < limit) out += REWARD_ALPHABET[b % REWARD_ALPHABET.length];
      if (out.length === REWARD_LENGTH) break;
    }
  }
  return REWARD_PREFIX + out;
}

export const isRewardCode = (v: unknown): v is string => typeof v === "string" && REWARD_PATTERN.test(v);

/** Normaliza lo que una persona escribe al buscar un folio (“if enc 7k4p2”). */
export function normalizeRewardCode(input: string): string {
  const compact = input.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const body = compact.startsWith("IFENC") ? compact.slice(5) : compact;
  return REWARD_PREFIX + body;
}

export function rewardWhatsappMessage(code: string): string {
  return `Hola, completé la encuesta de Inner Flow y quiero reclamar mi meditación gratis. Mi folio es: ${code}`;
}

export const REWARD_STATUS_LABEL: Record<RewardStatus, string> = { available: "Disponible", claimed: "Usado" };
export const REWARD_CHANNEL_LABEL: Record<RewardChannel, string> = { whatsapp: "WhatsApp", presencial: "En persona", otro: "Otro" };

/** Copy por defecto del cierre con regalo; settings.reward puede sobrescribirlo. */
export const REWARD_COPY = {
  headline: "Gracias por compartir tu experiencia",
  body: "Tu respuesta ya fue recibida. Como agradecimiento, tienes una meditación gratuita de Inner Flow.",
  note: "Guarda tu ticket o envíalo por WhatsApp cuando quieras usarlo. Tu folio es único y nos ayudará a identificar tu regalo.",
  title: "Meditación gratis",
  legend: "Presenta este ticket por WhatsApp para reservar tu regalo",
  fine: "Válido por una sola vez",
} as const;

export type RewardCopy = { [K in keyof typeof REWARD_COPY]: string };

export function formatIssued(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("es-MX", { timeZone: "America/Monterrey", day: "numeric", month: "short", year: "numeric" }).format(d);
}
