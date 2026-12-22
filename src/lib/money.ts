/** 2450000 ngwee -> "K24,500" */
export function formatK(ngwee: number): string {
  const whole = ngwee % 100 === 0;
  const n = new Intl.NumberFormat("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  return `K${n.format(ngwee / 100)}`;
}

/** "24,500.50" or 24500.5 -> 2450050. Returns null for anything that is not a plain amount. */
export function parseKwacha(input: string | number): number | null {
  const s = String(input).replace(/[,\s]/g, "").replace(/^(ZMW|K)/i, "");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(s)) return null;
  const [w, f = ""] = s.split(".");
  return Number(w) * 100 + Number(f.padEnd(2, "0"));
}

/** For gateways and structured data that want decimal kwacha. */
export const toDecimal = (ngwee: number) => (ngwee / 100).toFixed(2);
