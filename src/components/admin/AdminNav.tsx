"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Today" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/calendar", label: "Calendar" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/money", label: "Money" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminNav({ adminName }: { adminName: string }) {
  const path = usePathname();
  const router = useRouter();
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-cream/95 backdrop-blur dark:border-line-dark dark:bg-field-dark/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 md:px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cobalt text-[13px] font-black text-white" aria-hidden>
            Z
          </span>
          <span className="text-[13px] font-extrabold tracking-tight">Zen Fresh Ops</span>
        </div>
        <nav aria-label="Admin sections" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto px-1 md:order-none md:mx-0 md:w-auto md:flex-1 md:justify-center">
          {TABS.map((t) => {
            const active = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
                  active ? "bg-cobalt text-white" : "text-ink/60 hover:bg-ink/5 dark:text-white/60 dark:hover:bg-white/10"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="microlabel hidden text-ink/50 sm:block dark:text-white/50">{adminName}</span>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/admin/logout", { method: "POST" });
              router.push("/admin/login");
              router.refresh();
            }}
            className="rounded-full border border-ink/15 px-3 py-1.5 text-[12px] font-bold hover:border-danger hover:text-danger dark:border-line-dark"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
