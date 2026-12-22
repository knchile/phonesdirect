import type { Metadata } from "next";
import { ResetForm } from "@/components/shop/account-forms";
import { PageHead } from "@/components/shop/listing";

export const metadata: Metadata = { title: "Reset Password", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ searchParams }: PageProps<"/account/reset">) {
  return <div className="wrap"><PageHead title="Choose a new password" /><ResetForm token={String((await searchParams).token ?? "")} /></div>;
}
