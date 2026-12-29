import { redirect } from "next/navigation";
import { getAdminId } from "@/lib/session";
import LoginForm from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (await getAdminId()) redirect("/admin");
  return (
    <div className="flex min-h-screen items-center justify-center bg-cobalt px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-[var(--shadow-card)] dark:bg-panel-dark">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cobalt text-[16px] font-black text-white" aria-hidden>
            Z
          </span>
          <div>
            <p className="microlabel text-cobalt dark:text-skyblue">Zen Fresh Ops</p>
            <h1 className="font-display text-[22px] font-semibold">Staff sign in</h1>
          </div>
        </div>
        <LoginForm />
        <p className="microlabel mt-6 text-ink/40 dark:text-white/40">Single-admin access · credentials from env</p>
      </div>
    </div>
  );
}
