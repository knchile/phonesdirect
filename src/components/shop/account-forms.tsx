"use client";
import { useState } from "react";
import { register, resetPassword, saveProfile, signIn } from "@/app/actions/account";
import { useActionForm } from "@/components/ui/use-action-form";
import { Submit } from "@/components/ui/submit";
import { PROVINCES } from "@/lib/constants";
import { Field } from "./payment-fields";

const Err = ({ text }: { text?: string }) => (text ? <p role="alert" className="text-[15px] text-bad">{text}</p> : null);

export function SignInOrRegister({ helpHref }: { helpHref: string }) {
  const [mode, setMode] = useState<"in" | "new">("in");
  const [a, login, busyIn] = useActionForm(signIn, {});
  const [b, create, busyNew] = useActionForm(register, {});
  const tab = (on: boolean) => `min-h-11 flex-1 rounded-full text-sm font-medium transition ${on ? "bg-white shadow-sm" : "text-muted"}`;
  return (
    <div className="max-w-md">
      <div className="mb-7 flex rounded-full bg-mist p-1" role="group" aria-label="Sign in or create an account">
        <button type="button" aria-pressed={mode === "in"} className={tab(mode === "in")} onClick={() => setMode("in")}>Sign in</button>
        <button type="button" aria-pressed={mode === "new"} className={tab(mode === "new")} onClick={() => setMode("new")}>Create account</button>
      </div>
      {mode === "in" ? (
        <form key="in" onSubmit={login} className="space-y-5" noValidate>
          <Field name="phone" label="Phone number" type="tel" inputMode="tel" autoComplete="username" />
          <Field name="password" label="Password" type="password" autoComplete="current-password" />
          <Err text={a.error} /><Submit busy={busyIn} className="btn-primary w-full">Sign In</Submit>
          <p className="text-center text-sm text-muted">Forgot your password? <a href={helpHref} target="_blank" rel="noopener" className="link">Ask us for a reset link</a></p>
        </form>
      ) : (
        <form key="new" onSubmit={create} className="space-y-5" noValidate>
          <Field name="name" label="Full name" autoComplete="name" error={b.fields?.name} />
          <Field name="phone" label="Phone number" type="tel" inputMode="tel" autoComplete="username" error={b.fields?.phone} />
          <Field name="password" label="Password" type="password" autoComplete="new-password" error={b.fields?.password} hint="At least 8 characters" />
          <Err text={b.error} /><Submit busy={busyNew} className="btn-primary w-full">Create Account</Submit>
        </form>
      )}
    </div>
  );
}

export function ProfileForm({ c }: { c: { name: string; email: string | null; address: string | null; town: string | null; province: string | null } }) {
  const [s, onSubmit, busy] = useActionForm(saveProfile, {});
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <Field name="name" label="Full name" autoComplete="name" defaultValue={c.name} error={s.fields?.name} />
      <Field name="email" label="Email" optional type="email" autoComplete="email" defaultValue={c.email ?? ""} error={s.fields?.email} />
      <Field name="address" label="Delivery address" optional autoComplete="street-address" defaultValue={c.address ?? ""} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="town" label="Town or city" optional defaultValue={c.town ?? ""} />
        <div><label htmlFor="prov" className="field-label">Province</label><select id="prov" name="province" className="field" defaultValue={c.province ?? ""}><option value="">Choose</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></div>
      </div>
      <div className="flex items-center gap-4"><Submit busy={busy}>Save Details</Submit>{s.ok && <span role="status" className="text-sm text-good">Saved</span>}</div>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, onSubmit, busy] = useActionForm(resetPassword, {});
  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-5" noValidate>
      <input type="hidden" name="token" value={token} />
      <Field name="password" label="New password" type="password" autoComplete="new-password" error={s.fields?.password} hint="At least 8 characters" />
      <Err text={s.error} /><Submit busy={busy}>Set Password</Submit>
    </form>
  );
}
