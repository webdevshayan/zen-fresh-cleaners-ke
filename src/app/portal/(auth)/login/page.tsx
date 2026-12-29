import { redirect } from "next/navigation";
import { getPortalUserId } from "@/lib/session";
import PortalAuth from "@/components/portal/PortalAuth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function PortalLoginPage() {
  if (await getPortalUserId()) redirect("/portal/bookings");
  return (
    <div className="flex min-h-screen items-center justify-center bg-cobalt px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-[var(--shadow-card)] dark:bg-panel-dark">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cobalt text-[16px] font-black text-white" aria-hidden>
            Z
          </span>
          <div>
            <p className="microlabel text-cobalt dark:text-skyblue">Customer portal</p>
            <h1 className="font-display text-[20px] font-semibold">ZEN FRESH CLEANERS KE</h1>
          </div>
        </div>
        <PortalAuth />
        <div className="mt-5 border-t border-ink/10 pt-4 dark:border-line-dark">
          <a href="/" className="microlabel text-ink/50 dark:text-white/50">
            ← Back to zenfreshcleanerske.vercel.app
          </a>
        </div>
      </div>
    </div>
  );
}
