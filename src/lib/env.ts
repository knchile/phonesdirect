export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
export const holdMinutes = () => Math.max(5, Number(process.env.ORDER_HOLD_MINUTES) || 30);
