"use client";

import { useState } from "react";

type Zone = {
  title: string;
  window: string;
  desc: string;
  estates: string;
  popular: string;
};

export default function ZonesClient({ zones }: { zones: Record<string, Zone> }) {
  const keys = Object.keys(zones);
  const [active, setActive] = useState(keys[0]);
  const z = zones[active];

  return (
    <main className="pb-20">
      <section className="border-b border-ink/10 px-4 pt-10 pb-8 md:px-8 dark:border-line-dark">
        <div className="mx-auto max-w-6xl space-y-5">
          <p className="microlabel text-cobalt dark:text-skyblue">Nairobi dispatch zones · South C based crews</p>
          <h1 className="font-display text-[34px] leading-tight font-semibold md:text-[48px]">
            Same-day crews across the estates you know.
          </h1>
          <div className="flex flex-wrap gap-2">
            {keys.map((key) => {
              const selected = key === active;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActive(key)}
                  className={`rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${
                    selected ? "bg-cobalt text-white" : "border border-ink/12 bg-white text-ink/70 hover:border-cobalt dark:border-line-dark dark:bg-panel-dark dark:text-white/70"
                  }`}
                >
                  {zones[key].title.split(",")[0].replace("Nairobi ", "").replace("CBD, Upper Hill & ", "CBD & ")}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-12 md:grid-cols-3 md:px-8">
        <div className="pattern-tile rounded-3xl p-1.5 md:col-span-2">
          <div className="floating-card h-full space-y-4 p-6 md:p-8">
            <span className="microlabel text-cobalt dark:text-skyblue">{z.window}</span>
            <h2 className="font-display text-[26px] font-semibold md:text-[32px]">{z.title}</h2>
            <p className="text-[15px] leading-relaxed text-ink/70 dark:text-white/70">{z.desc}</p>
            <div className="grid grid-cols-1 gap-4 border-t border-ink/10 pt-4 sm:grid-cols-2 dark:border-line-dark">
              <div>
                <p className="microlabel text-ink/50 dark:text-white/50">Estates covered</p>
                <p className="mt-1 text-[14px] font-semibold">{z.estates}</p>
              </div>
              <div>
                <p className="microlabel text-ink/50 dark:text-white/50">Most booked here</p>
                <p className="mt-1 text-[14px] font-semibold text-cobalt dark:text-skyblue">{z.popular}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a href="/#quote-form" className="btn-primary">
                Book this zone
              </a>
              <a
                href="https://wa.me/254119222333?text=Hi%20ZEN%20FRESH%20CLEANERS%20KE%2C%20I%E2%80%99d%20like%20a%20quote%20in%20my%20area."
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                WhatsApp dispatch
              </a>
            </div>
          </div>
        </div>

        <aside className="floating-card space-y-4 p-6">
          <h3 className="font-display text-[18px] font-semibold">All zones at a glance</h3>
          <ul className="space-y-3">
            {keys.map((key) => (
              <li key={key}>
                <button type="button" onClick={() => setActive(key)} className="w-full text-left">
                  <p className={`text-[13.5px] font-extrabold ${key === active ? "text-cobalt dark:text-skyblue" : ""}`}>{zones[key].title}</p>
                  <p className="microlabel text-ink/45 dark:text-white/45">{zones[key].window}</p>
                </button>
              </li>
            ))}
          </ul>
          <div className="rounded-2xl bg-cream-deep/70 p-3.5 text-[12.5px] dark:bg-black/20">
            Same-day slots fill by 10 AM in Westlands &amp; CBD. Next-day for Runda/Gigiri, Karen and Kiambu Rd.
          </div>
        </aside>
      </section>
    </main>
  );
}
