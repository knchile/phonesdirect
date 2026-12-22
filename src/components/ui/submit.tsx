"use client";
import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";

export function Submit({ children, className = "btn-primary", confirm, disabled, busy = false, ...rest }: React.ComponentProps<"button"> & { confirm?: string; busy?: boolean }) {
  const status = useFormStatus();
  const pending = status.pending || busy;
  return (
    <button type="submit" className={className} disabled={pending || disabled}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined} {...rest}>
      {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}{children}
    </button>
  );
}
