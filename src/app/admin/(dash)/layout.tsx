import { redirect } from "next/navigation";
import { getAdminId } from "@/lib/session";
import { one } from "@/lib/db";
import AdminNav from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

/** Server-side auth check on EVERY admin route (children render only when signed in). */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const adminId = await getAdminId();
  if (!adminId) redirect("/admin/login");
  const admin = await one<{ name: string; username: string }>(
    "SELECT name, username FROM admin_users WHERE id = ? AND active = 1",
    [adminId],
  );
  if (!admin) redirect("/admin/login");

  return (
    <div className="min-h-screen bg-cream dark:bg-field-dark">
      <AdminNav adminName={admin.name} />
      <main className="mx-auto w-full max-w-6xl px-3 py-5 md:px-8 md:py-7">{children}</main>
    </div>
  );
}
