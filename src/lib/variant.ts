import { CONDITION_LABEL, type Condition } from "./constants";

type V = { storage: string | null; colour: string | null; condition: Condition; batteryHealth: number | null; sim?: string | null };

/** "256GB, Deep Blue, Used, 89% battery" */
export function variantLabel(v: V): string {
  return [v.storage, v.colour, CONDITION_LABEL[v.condition], v.batteryHealth ? `${v.batteryHealth}% battery` : null, v.sim || null]
    .filter(Boolean).join(", ");
}

/** "1TB" -> 1024, for sorting */
export const storageSize = (s: string | null) => {
  const m = /^(\d+)\s*(GB|TB)$/i.exec(s ?? "");
  return m ? Number(m[1]) * (m[2].toUpperCase() === "TB" ? 1024 : 1) : 0;
};
