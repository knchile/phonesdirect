/** Zambian mobile numbers, stored as 260XXXXXXXXX (the format wa.me and Lipila use). */

export type MobileNetwork = "airtel_money" | "mtn_momo" | "zamtel";

const PREFIXES: Record<string, MobileNetwork> = {
  "97": "airtel_money", "77": "airtel_money", "57": "airtel_money",
  "96": "mtn_momo", "76": "mtn_momo", "56": "mtn_momo",
  "95": "zamtel", "75": "zamtel", "55": "zamtel",
};

export function normalisePhone(input: string): string | null {
  let d = input.replace(/[\s\-().]/g, "").replace(/^\+/, "").replace(/^00/, "");
  if (!/^\d+$/.test(d)) return null;
  if (d.startsWith("260")) d = d.slice(3);
  else if (d.startsWith("0")) d = d.slice(1);
  if (d.length !== 9 || !(d.slice(0, 2) in PREFIXES)) return null;
  return `260${d}`;
}

export const networkOf = (e164: string): MobileNetwork | null => PREFIXES[e164.slice(3, 5)] ?? null;

/** 260964790638 -> "0964 790 638" */
export function displayPhone(e164: string): string {
  const local = `0${e164.replace(/^260/, "")}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

export function whatsappUrl(e164: string, message?: string): string {
  return `https://wa.me/${e164}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
