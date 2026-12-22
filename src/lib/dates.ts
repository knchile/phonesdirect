const opts = { timeZone: "Africa/Lusaka" } as const;
export const dateTime = (d: Date | string) => new Date(d).toLocaleString("en-GB", { ...opts, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const dateOnly = (d: Date | string) => new Date(d).toLocaleDateString("en-GB", { ...opts, day: "numeric", month: "short", year: "numeric" });
