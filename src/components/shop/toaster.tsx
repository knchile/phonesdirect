"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Kind = "bag" | "error" | "info";
type Toast = { id: number; text: string; kind: Kind };
export const toast = (text: string, kind: Kind = "info") => { window.dispatchEvent(new CustomEvent("pd-toast", { detail: { text, kind } })); };

export function Toaster() {
  const [t, setT] = useState<Toast | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      const id = Date.now();
      setT({ id, ...(e as CustomEvent<{ text: string; kind: Kind }>).detail });
      clearTimeout(timer); timer = setTimeout(() => setT(null), 4500);
    };
    window.addEventListener("pd-toast", on);
    return () => { window.removeEventListener("pd-toast", on); clearTimeout(timer); };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4" role="status" aria-live="polite">
      {t && (
        <div key={t.id} className={`rise pointer-events-auto flex items-center gap-4 rounded-full px-5 py-3 text-sm font-medium text-white shadow-xl ${t.kind === "error" ? "bg-bad" : "bg-ink"}`}>
          {t.text}
          {t.kind === "bag" && <Link href="/cart" onClick={() => setT(null)} className="underline underline-offset-4">View bag</Link>}
        </div>
      )}
    </div>
  );
}
