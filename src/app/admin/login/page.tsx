import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminLogin } from "@/app/actions/admin";
import { ActionForm, Text } from "@/components/admin/ui";
import { Logo } from "@/components/ui/logo";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign In" };
export default async function Page() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center bg-mist p-5"><div className="w-full max-w-sm rounded-[1.75rem] bg-white p-8">
      <Logo name="Phones Direct" /><h1 className="mt-8 mb-6 text-2xl font-semibold">Sign in to the dashboard</h1>
      <ActionForm action={adminLogin} submit="Sign In" button="btn-primary w-full"><Text label="Email" name="email" type="email" autoComplete="username" required /><Text label="Password" name="password" type="password" autoComplete="current-password" required /></ActionForm>
    </div></main>
  );
}
