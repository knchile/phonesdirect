"use client";
import { Check, LoaderCircle, ShoppingBag } from "lucide-react";
import { useState, useTransition } from "react";
import { addToCart } from "@/app/actions/cart";
import { toast } from "./toaster";

export function AddToBag({ variantId, quantity = 1, disabled, className, label }: { variantId: string; quantity?: number; disabled?: boolean; className: string; label?: string }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={className} disabled={disabled || pending} aria-label={disabled ? undefined : label}
      onClick={() => start(async () => {
        const r = await addToCart(variantId, quantity);
        if (!r.ok) { toast(r.error, "error"); return; }
        toast("Added to your bag", "bag");
        setDone(true); setTimeout(() => setDone(false), 1800);
      })}>
      {pending ? <LoaderCircle className="size-4 animate-spin" /> : done ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
      {disabled ? "Sold Out" : done ? "Added" : "Add to Bag"}
    </button>
  );
}
