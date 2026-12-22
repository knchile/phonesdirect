import { AdminNav } from "@/components/admin/nav";
import { requireAdmin } from "@/lib/auth";
import { getGateway } from "@/services/payments";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const gw = getGateway();
  const note = !gw ? "Payments are off: no Lipila API key is configured, so customers are sent to WhatsApp to order."
    : gw.environment === "sandbox" ? "Lipila is in sandbox mode. Payments are tests and orders are left out of sales." : null;
  return (
    <div className="min-h-dvh bg-mist">
      <AdminNav name={me.name} />
      <main className="p-4 sm:p-8 lg:ml-60">{note && <p className="mb-6 rounded-xl bg-[#ffe9b8] px-4 py-3 text-sm text-[#5c3c00]">{note}</p>}<div className="mx-auto max-w-[1180px]">{children}</div></main>
    </div>
  );
}
