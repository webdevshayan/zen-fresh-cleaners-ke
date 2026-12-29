"use client";

import { useState } from "react";
import { prefillQuoteForm } from "./Estimator";
import type { SvcOpt } from "./Estimator";

type SvcDef = {
  key: string;
  tag: string;
  title: string;
  meta: string;
  desc: string;
  items: string[];
  /** matches DB service slug */
  slug: string;
  sizeBand: string;
};

const SERVICES: SvcDef[] = [
  {
    key: "deep",
    tag: "01 / Residential reset",
    title: "Full Home Deep Cleaning",
    meta: "2–4 Cleaners · 3–6 hrs",
    desc: "Top-to-bottom scrubbing of kitchens, bathrooms, window tracks, light switches, and skirting boards for occupied apartments and family homes.",
    items: [
      "Kitchen hood & hob degreasing",
      "Bathroom shower & tile descaling",
      "Window tracks, frames & sills",
      "Supervisor walk-through sign-off",
    ],
    slug: "deep-cleaning",
    sizeBand: "3–4",
  },
  {
    key: "sofa",
    tag: "02 / Upholstery care",
    title: "Sofa & Sectional Cleaning",
    meta: "1–2 Techs · 1.5–3 hrs",
    desc: "Controlled-moisture hot-water extraction that lifts Nairobi dust, food stains, and odors from fabric, velvet, and leatherette sofas without soaking cushions.",
    items: [
      "Armrest & headrest stain pre-treat",
      "Low-moisture hot-water extraction",
      "Odor & allergen neutralization",
      "Fast-dry airflow finishing",
    ],
    slug: "sofa-cleaning",
    sizeBand: "1–2",
  },
  {
    key: "carpet",
    tag: "03 / Floor fibers",
    title: "Carpet & Area Rug Cleaning",
    meta: "1–2 Techs · 1.5–3 hrs",
    desc: "High-suction extraction lifting traffic-lane dullness, pet hair, and trapped dust from wall-to-wall carpets and living room rugs.",
    items: [
      "Traffic-lane spot pre-treatment",
      "Rotary agitation & deep extraction",
      "Edge & fringe detailing",
      "Same-day dry-ready finish",
    ],
    slug: "carpet-cleaning",
    sizeBand: "1–2",
  },
  {
    key: "mattress",
    tag: "04 / Sleep hygiene",
    title: "Mattress Sanitization",
    meta: "1–2 Techs · 1–2 hrs",
    desc: "Dual-sided extraction and allergen sanitization for king, queen, and kids mattresses to remove dust mites, sweat marks, and odors.",
    items: [
      "UV-C & HEPA dust-mite extraction",
      "Targeted stain & odor treatment",
      "Both-sides fabric sanitization",
      "Child-safe, non-toxic solutions",
    ],
    slug: "mattress-cleaning",
    sizeBand: "1–2",
  },
  {
    key: "curtain",
    tag: "05 / Window drapes",
    title: "Curtain & Sheer Cleaning",
    meta: "1–2 Techs · 2–3 hrs",
    desc: "On-site steam refresh or careful take-down, wash, and re-hanging for blackout drapes, sheers, and pleated living room curtains.",
    items: [
      "On-site vertical steam refresh",
      "Optional take-down & re-hang",
      "Pleat & hem dust removal",
      "Fabric-safe temperature control",
    ],
    slug: "curtain-cleaning",
    sizeBand: "1–2",
  },
  {
    key: "move",
    tag: "06 / Landlord handover",
    title: "Move-In & Post-Construction",
    meta: "3–5 Cleaners · 4–8 hrs",
    desc: "Empty-unit deep reset for incoming tenants, landlord key handovers, and newly renovated homes with fine builders dust and paint flecks.",
    items: [
      "Inside wardrobes, cabinets & drawers",
      "Paint-speck & builders-dust removal",
      "Balcony, glass & railing wash",
      "Deposit-ready final inspection",
    ],
    slug: "move-in-move-out-cleaning",
    sizeBand: "3–4",
  },
  {
    key: "office",
    tag: "07 / Commercial care",
    title: "Office & Commercial Cleaning",
    meta: "2–5 Cleaners · Flexible",
    desc: "Scheduled or one-off deep cleaning for Nairobi offices, clinics, and retail spaces—timed before hours, after hours, or on weekends.",
    items: [
      "Workstations, desks & glass partitions",
      "Boardrooms, reception & kitchens",
      "Washroom descaling & sanitization",
      "After-hours & weekend slots",
    ],
    slug: "office-commercial-cleaning",
    sizeBand: "3–4",
  },
];

export default function ServicesShowcase({ services }: { services: SvcOpt[] }) {
  const [active, setActive] = useState(0);
  const svc = SERVICES[active];
  const dbSvc = services.find((s) => s.slug === svc.slug);

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Service selector pills */}
      <div className="flex flex-row flex-wrap gap-2 lg:col-span-5 lg:flex-col">
        {SERVICES.map((s, i) => {
          const selected = i === active;
          return (
            <button
              key={s.key}
              type="button"
              aria-selected={selected}
              onClick={() => setActive(i)}
              className={`flex items-center gap-3 rounded-full border px-4 py-2.5 text-left text-[13.5px] font-bold transition-colors lg:rounded-2xl ${
                selected
                  ? "border-cobalt bg-cobalt text-white"
                  : "border-ink/12 bg-white text-ink/75 hover:border-cobalt/50 dark:border-line-dark dark:bg-panel-dark dark:text-white/75"
              }`}
            >
              <span
                className={`font-mono text-[11px] ${selected ? "text-citron" : "text-ink/40 dark:text-white/40"}`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              {s.title.replace(" Cleaning", "").replace("Full Home ", "")}
            </button>
          );
        })}
      </div>

      {/* Detail panel — floating card over patterned field */}
      <div className="lg:col-span-7">
        <div className="pattern-tile rounded-3xl p-1.5">
          <div className="floating-card p-6 sm:p-8">
            <span className="microlabel text-cobalt dark:text-skyblue">{svc.tag}</span>
            <h3 className="mt-1 font-display text-[26px] leading-tight font-semibold">{svc.title}</h3>
            <span className="mt-3 inline-block rounded-full bg-citron/25 px-3 py-1 font-mono text-[12px] font-semibold text-amber-800 dark:text-citron">
              {svc.meta}
            </span>
            <p className="mt-4 text-[15.5px] leading-relaxed text-ink/70 dark:text-white/70">{svc.desc}</p>
            <ul className="mt-5 grid grid-cols-1 gap-3 text-[14.5px] sm:grid-cols-2">
              {svc.items.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-cobalt dark:text-skyblue" aria-hidden>
                    check_circle
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  if (dbSvc) {
                    prefillQuoteForm({
                      serviceId: dbSvc.id,
                      serviceName: dbSvc.name,
                      sizeBand: svc.sizeBand,
                      addons: [],
                      low: 0,
                      high: 0,
                    });
                  }
                  document.getElementById("quote-form")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-2 rounded-full bg-cobalt px-6 py-3 text-[14px] font-bold text-white hover:bg-cobalt-deep"
              >
                Quote this service
                <span className="material-symbols-outlined text-[18px]" aria-hidden>
                  arrow_forward
                </span>
              </button>
              <a
                href={`/service-detail#${svc.key}`}
                className="inline-flex items-center gap-2 rounded-full border border-cobalt/40 px-6 py-3 text-[14px] font-bold text-cobalt dark:border-skyblue/50 dark:text-skyblue"
              >
                Full scope
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
