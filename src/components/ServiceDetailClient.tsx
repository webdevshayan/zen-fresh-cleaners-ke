"use client";

import { useState } from "react";

type Svc = {
  eyebrow: string;
  title: string;
  subtitle: string;
  img?: string;
  alt?: string;
  team: string;
  duration: string;
  dry: string;
  equipment: string;
  wa?: string;
  items: string[];
};

const ORDER = ["deep", "sofa", "carpet", "mattress", "handover"] as const;

export default function ServiceDetailClient({ data }: { data: Record<string, Svc> }) {
  const [active, setActive] = useState<string>("deep");
  const svc = data[active];

  return (
    <main className="pb-24">
      {/* Hero + tab bar */}
      <section className="border-b border-ink/10 px-4 pt-10 pb-8 md:px-8 dark:border-line-dark">
        <div className="mx-auto max-w-6xl space-y-5">
          <p className="microlabel text-cobalt dark:text-skyblue">Service details · Room-by-room scope</p>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Select Service Item">
            {ORDER.map((key, i) => {
              const s = data[key];
              const selected = key === active;
              return (
                <button
                  key={key}
                  type="button"
                  aria-selected={selected}
                  onClick={() => {
                    setActive(key);
                    history.replaceState(null, "", `#${key}`);
                  }}
                  id={key}
                  className={`rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${
                    selected
                      ? "bg-cobalt text-white"
                      : "border border-ink/12 bg-white text-ink/70 hover:border-cobalt dark:border-line-dark dark:bg-panel-dark dark:text-white/70"
                  }`}
                >
                  {s.title.replace(" Cleaning", "").replace("Full Home ", "").replace(" & Area Rug", "") || `Service ${i + 1}`}
                </button>
              );
            })}
          </div>
          <div className="pattern-tile rounded-3xl p-1.5">
            <div className="floating-card grid grid-cols-1 items-center gap-6 p-6 md:grid-cols-2 md:p-8">
              <div>
                <span className="microlabel text-cobalt dark:text-skyblue">{svc.eyebrow}</span>
                <h1 className="mt-1 font-display text-[32px] leading-tight font-semibold md:text-[44px]">{svc.title}</h1>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/70 dark:text-white/70">{svc.subtitle}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {[["Crew", svc.team], ["Duration", svc.duration], ["Dry time", svc.dry]].map(([k, v]) => (
                    <span key={k} className="rounded-full bg-cream-deep px-3.5 py-1.5 text-[12.5px] dark:bg-white/10">
                      <b>{k}:</b> {v}
                    </span>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a href="/#quote-form" className="btn-primary">
                    Get a quote for this
                    <span className="material-symbols-outlined text-[18px]" aria-hidden>
                      arrow_forward
                    </span>
                  </a>
                  {svc.wa && (
                    <a href={svc.wa} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden>
                        chat
                      </span>
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
              {svc.img && (
                <div className="overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={svc.img} alt={svc.alt || svc.title} className="block aspect-[4/3] w-full object-cover" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Includes + Equipment */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-14 md:grid-cols-2 md:px-8">
        <div className="floating-card p-6">
          <h2 className="font-display text-[22px] font-semibold">What this service includes</h2>
          <ul className="mt-4 space-y-3 text-[14.5px]">
            {svc.items.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-cobalt dark:text-skyblue" aria-hidden>
                  check_circle
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="floating-card p-6">
          <h2 className="font-display text-[22px] font-semibold">Equipment &amp; surface care</h2>
          <p className="mt-4 text-[14.5px] leading-relaxed text-ink/70 dark:text-white/70">{svc.equipment}</p>
          <p className="mt-4 rounded-xl bg-cream-deep/70 p-3.5 text-[13px] font-semibold dark:bg-black/20">
            Every job ends with a supervisor walk-through and your final sign-off.
          </p>
        </div>
      </section>

      {/* Cross-sell strip */}
      <section className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
        <div className="flex flex-col justify-between gap-5 rounded-3xl bg-cobalt p-6 text-white md:flex-row md:items-center md:p-8">
          <div>
            <span className="microlabel text-white/85">Not sure which service fits?</span>
            <h2 className="mt-1 font-display text-[24px] font-semibold">Get an instant estimate in under a minute.</h2>
          </div>
          <a href="/#packages" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-citron px-6 py-3 text-[14px] font-bold text-ink">
            Open the estimator
            <span className="material-symbols-outlined text-[18px]" aria-hidden>
              arrow_forward
            </span>
          </a>
        </div>
      </section>
    </main>
  );
}
