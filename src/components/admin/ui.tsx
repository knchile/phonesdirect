"use client";
import { ImagePlus, LoaderCircle, X } from "lucide-react";
import Image from "next/image";
import { useActionState, useId, useState } from "react";
import type { State } from "@/app/actions/admin";
import { Submit } from "@/components/ui/submit";
import { useActionForm } from "@/components/ui/use-action-form";
import { uploadPhoto } from "./upload";

export const Message = ({ s }: { s: State }) => (s.error || s.ok ? <p role={s.error ? "alert" : "status"} className={`text-sm ${s.error ? "text-bad" : "text-good"}`}>{s.error ?? s.ok}</p> : null);

/** Form wired to a server action. Fields keep what was typed because the form never remounts. */
export function ActionForm({ action, children, submit = "Save", className = "space-y-5", button = "btn-primary btn-sm", confirm }: {
  action: (s: State, f: FormData) => Promise<State>; children?: React.ReactNode; submit?: string; className?: string; button?: string; confirm?: string;
}) {
  const [s, onSubmit, pending] = useActionForm(action, {}, confirm);
  return (
    <form className={className} onSubmit={onSubmit}>
      {children}
      <div className="flex flex-wrap items-center gap-3"><button className={button} disabled={pending}>{pending && <LoaderCircle className="size-4 animate-spin" />}{submit}</button><Message s={s} /></div>
    </form>
  );
}

export function Text({ label, name, hint, rows, ...p }: { label: string; name: string; hint?: string; rows?: number } & Omit<React.ComponentProps<"input">, "name">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {rows ? <textarea id={id} name={name} rows={rows} className="field text-sm" defaultValue={p.defaultValue} maxLength={p.maxLength} /> : <input id={id} name={name} className="field text-sm" {...p} />}
      {hint && <p className="mt-1 text-[13px] text-muted">{hint}</p>}
    </div>
  );
}
export const Toggle = ({ label, name, defaultChecked, hint }: { label: string; name: string; defaultChecked?: boolean; hint?: string }) => (
  <label className="flex items-start gap-3 text-sm"><input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-5 accent-ink" /><span className="font-medium">{label}{hint && <span className="block font-normal text-muted">{hint}</span>}</span></label>
);

export function ImageField({ name, label, value, hint }: { name: string; label: string; value: string | null; hint?: string }) {
  const [url, setUrl] = useState(value ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div>
      <p className="field-label">{label}</p><input type="hidden" name={name} value={url} />
      <div className="flex items-center gap-4">
        {url && <span className="relative h-24 w-32 overflow-hidden rounded-xl bg-mist"><Image src={url} alt="" fill sizes="128px" className="object-contain" /><button type="button" aria-label="Remove image" className="absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-white shadow" onClick={() => setUrl("")}><X className="size-4" /></button></span>}
        <label className="btn-secondary btn-sm has-focus-visible:outline-2">{busy ? <LoaderCircle className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}{url ? "Replace" : "Upload"}
          <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); setErr(""); try { setUrl(await uploadPhoto(f)); } catch (x) { setErr((x as Error).message); } setBusy(false); }} /></label>
      </div>
      {(err || hint) && <p className={`mt-1.5 text-[13px] ${err ? "text-bad" : "text-muted"}`}>{err || hint}</p>}
    </div>
  );
}

/** For one-click actions that need no message. */
export function QuickForm({ action, values, children, className, confirm, label }: { action: (f: FormData) => Promise<void>; values: Record<string, string>; children: React.ReactNode; className?: string; confirm?: string; label?: string }) {
  return <form action={action}>{Object.entries(values).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<Submit className={className} confirm={confirm} aria-label={label}>{children}</Submit></form>;
}

export function ResetLink({ id, phone, action }: { id: string; phone: string; action: (s: State & { link?: string }, f: FormData) => Promise<State & { link?: string }> }) {
  const [s, run] = useActionState(action, {});
  if (s.link) return <a className="link text-sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${phone}?text=${encodeURIComponent(`Use this link within one hour to choose a new Phones Direct password: ${s.link}`)}`}>Send on WhatsApp</a>;
  return <form action={run}><input type="hidden" name="id" value={id} /><Submit className="link min-h-10 text-sm" confirm="Only send a reset link to the phone number on this account. Create it?">Reset link</Submit></form>;
}
