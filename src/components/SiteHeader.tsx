"use client";

import { useState } from "react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/#services", label: "Services" },
  { href: "/#packages", label: "Packages" },
  { href: "/service-detail", label: "Service Details" },
  { href: "/nairobi-areas", label: "Nairobi Areas" },
  { href: "/portal", label: "My Account" },
];

export function ThemeToggle({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      aria-label="Toggle dark mode"
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 bg-white/70 dark:border-line-dark dark:bg-panel-dark ${className}`}
      onClick={() => {
        const root = document.documentElement;
        const dark = root.classList.toggle("dark");
        try {
          localStorage.setItem("zfc-theme", dark ? "dark" : "light");
        } catch {}
      }}
    >
      <span className="material-symbols-outlined text-[20px] hidden dark:block" aria-hidden>
        light_mode
      </span>
      <span className="material-symbols-outlined text-[20px] dark:hidden" aria-hidden>
        dark_mode
      </span>
    </button>
  );
}

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-cream/90 backdrop-blur-md dark:border-line-dark dark:bg-field-dark/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
        <a href="/" className="inline-flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cobalt text-[15px] font-black text-white" aria-hidden>
            Z
          </span>
          <span className="whitespace-nowrap font-body text-[15px] font-extrabold tracking-tight dark:text-white">
            ZEN FRESH <span className="hidden sm:inline">CLEANERS KE</span>
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex">
          {LINKS.map((l, i) => (
            <a
              key={l.href}
              href={l.href}
              className={`text-[13.5px] font-bold whitespace-nowrap transition-colors ${
                i === 0 ? "text-cobalt dark:text-skyblue" : "text-ink/70 hover:text-cobalt dark:text-white/70 dark:hover:text-skyblue"
              }`}
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="tel:0119222333"
            data-track="call_click"
            className="hidden items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-[13px] font-bold transition-colors hover:border-cobalt sm:inline-flex dark:border-line-dark dark:text-white"
          >
            <span className="material-symbols-outlined text-[18px] text-cobalt dark:text-skyblue" aria-hidden>
              call
            </span>
            0119 222 333
          </a>
          <ThemeToggle />
          <a href="/#quote-form" className="hidden items-center rounded-full bg-cobalt px-5 py-2 text-[13px] font-bold text-white transition-colors hover:bg-cobalt-deep sm:inline-flex">
            Get a Free Quote
          </a>
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream-deep lg:hidden dark:bg-panel-dark"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden>
              menu
            </span>
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute top-0 right-0 flex h-full w-[86vw] max-w-sm flex-col justify-between overflow-y-auto bg-cream p-5 dark:bg-field-dark">
            <div>
              <div className="flex items-center justify-between border-b border-ink/10 pb-3 dark:border-line-dark">
                <span className="microlabel text-ink/60 dark:text-white/60">Quick navigation</span>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream-deep dark:bg-panel-dark"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden>
                    close
                  </span>
                </button>
              </div>
              <nav className="mt-3 flex flex-col gap-1">
                {LINKS.concat({ href: "/#faq", label: "FAQ" }).map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-[15px] font-bold hover:bg-cream-deep dark:text-white dark:hover:bg-panel-dark"
                  >
                    {l.label}
                  </a>
                ))}
                <a href="/admin" className="rounded-xl px-3 py-2.5 text-[13px] font-semibold text-ink/50 dark:text-white/50">
                  Staff sign in
                </a>
              </nav>
            </div>
            <div className="flex flex-col gap-2.5 border-t border-ink/10 pt-4 dark:border-line-dark">
              <a href="/#quote-form" onClick={() => setOpen(false)} className="inline-flex items-center justify-center rounded-full bg-cobalt py-3 text-[14px] font-bold text-white">
                Get a Free Quote
              </a>
              <div className="grid grid-cols-2 gap-2.5">
                <a href="tel:0119222333" className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink/15 py-2.5 text-[13px] font-bold dark:border-line-dark">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden>
                    call
                  </span>
                  Call
                </a>
                <a
                  href="https://wa.me/254119222333?text=Hi%20ZEN%20FRESH%20CLEANERS%20KE%2C%20I%E2%80%99d%20like%20a%20cleaning%20quote."
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="whatsapp_click"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-citron py-2.5 text-[13px] font-bold text-ink"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden>
                    chat
                  </span>
                  WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
