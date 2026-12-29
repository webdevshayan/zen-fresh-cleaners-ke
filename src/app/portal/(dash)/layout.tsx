import { redirect } from "next/navigation";
import { getPortalUserId } from "@/lib/session";
import { one } from "@/lib/db";
import PortalNav from "@/components/portal/PortalNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account", robots: { index: false, follow: false } };

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const userId = await getPortalUserId();
  if (!userId) redirect("/portal/login");
  const client = await one<{ name: string }>(
    "SELECT c.name FROM portal_users u JOIN clients c ON c.id = u.client_id WHERE u.id = ?",
    [userId],
  );
  if (!client) redirect("/portal/login");
  return (
    <div className="min-h-screen bg-cream pb-16 dark:bg-field-dark">
      <PortalNav clientName={client.name} />
      <main className="mx-auto w-full max-w-2xl px-4 py-5">{children}</main>
    </div>
  );
}
