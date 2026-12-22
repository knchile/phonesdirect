"use client";
import { startTransition, useActionState, type FormEvent } from "react";

/**
 * React clears a form after <form action>, losing what the customer typed when there is a mistake.
 * Submitting through onSubmit keeps every field as it was.
 */
export function useActionForm<S>(action: (state: Awaited<S>, form: FormData) => S | Promise<S>, initial: Awaited<S>, confirm?: string) {
  const [state, run, pending] = useActionState(action, initial);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending || (confirm && !window.confirm(confirm))) return;
    const form = new FormData(e.currentTarget);
    startTransition(() => run(form));
  };
  return [state, onSubmit, pending] as const;
}
