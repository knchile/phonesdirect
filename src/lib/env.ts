/** SITE_URL once you have a domain. Until then, the address Vercel gives the project. */
export const siteUrl = () => {
  const host = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
  return (process.env.SITE_URL || (host ? `https://${host}` : "http://localhost:3000")).replace(/\/+$/, "");
};
export const holdMinutes = () => Math.max(5, Number(process.env.ORDER_HOLD_MINUTES) || 30);
