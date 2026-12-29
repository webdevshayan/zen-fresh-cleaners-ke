"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const TABS = [
  { href: "/portal/bookings", label: "My booking" },
  { href: "/portal/quote", label: "My quote" },
  { href: "/portal/history", label: "History" },
];

export default function PortalNav({ clientName }: { clientName: string }) {
  const path = usePathname();
  const router = useRouter();
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-cream/95 backdrop-blur dark:border-line-dark dark:bg-field-dark/95">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cobalt text-[13px] font-black text-white" aria-hidden>
            Z
          </span>
          <div>
            <p className="text-[13px] font-extrabold leading-tight">Zen Fresh</p>
            <p className="microlabel text-ink/45 dark:text-white/45">Hi, {clientName}</p>
          </div>
        </div>
        <nav className="ml-auto flex gap-1 overflow-x-auto">
          {TABS.map((t) => {
            const active = path === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-bold ${active ? "bg-cobalt text-white" : "text-ink/60 dark:text-white/60"}`}
              >
                {t.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/portal/logout", { method: "POST" });
              router.push("/portal/login");
              router.refresh();
            }}
            className="whitespace-nowrap rounded-full border border-ink/15 px-3 py-1.5 text-[12.5px] font-bold dark:border-line-dark"
          >
            Sign out
          </button>
        </nav>
      </div>
    </header>
  );
}
