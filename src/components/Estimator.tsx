"use client";

import { useEffect, useMemo, useState } from "react";

export type SvcOpt = { id: number; slug: string; name: string };
export type AddonOpt = { id: number; name: string };

const SIZES = [
  { value: "1–2", label: "1–2 Bedrooms / Compact Zone" },
  { value: "3–4", label: "3–4 Bedrooms / Medium Office" },
  { value: "5+", label: "5+ Bedrooms / Large Commercial" },
];

const CREW: Record<string, string> = {
  "1–2": "2–3 Cleaners",
  "3–4": "3–4 Cleaners",
  "5+": "4–5 Cleaners",
};

export type Prefill = {
  serviceId: number;
  serviceName: string;
  sizeBand: string;
  addons: { id: number; name: string }[];
  low: number;
  high: number;
};

export function prefillQuoteForm(p: Prefill) {
  window.dispatchEvent(new CustomEvent("zfc:prefill", { detail: p }));
}

/**
 * Honest instant estimate (M2): reads the live rate card via /api/estimate and
 * shows a real KES low–high range. "Apply" loads the full scope into the quote form.
 */
export default function Estimator({ services, addons }: { services: SvcOpt[]; addons: AddonOpt[] }) {
  const [serviceId, setServiceId] = useState(services[0]?.id ?? 0);
  const [size, setSize] = useState("1–2");
  const [addonIds, setAddonIds] = useState<number[]>([]);
  const [est, setEst] = useState<{ low: number; high: number } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    const qs = new URLSearchParams({ service: String(serviceId), size });
    if (addonIds.length) qs.set("addons", addonIds.join(","));
    fetch(`/api/estimate?${qs}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => setEst(d.low != null ? { low: d.low, high: d.high } : null))
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [serviceId, size, addonIds]);

  const svcName = useMemo(
    () => services.find((s) => s.id === serviceId)?.name ?? "Cleaning",
    [services, serviceId],
  );
  const chosenAddons = addons.filter((a) => addonIds.includes(a.id));

  return (
    <div className="floating-card p-6">
      <div className="space-y-1.5">
        <span className="microlabel text-cobalt dark:text-skyblue">Instant estimate</span>
        <h3 className="font-display text-[22px] font-semibold">How much for my clean?</h3>
        <p className="text-[13.5px] text-ink/60 dark:text-white/60">
          Real numbers from our rate card — final quote confirmed before arrival.
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-bold">Primary Service</span>
          <select className="input" value={serviceId} onChange={(e) => setServiceId(Number(e.target.value))}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-bold">Bedrooms / Zones</span>
          <select className="input" value={size} onChange={(e) => setSize(e.target.value)}>
            {SIZES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        {addons.length > 0 && (
          <div className="space-y-2">
            <span className="text-[13.5px] font-bold">Optional Add-Ons</span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {addons.map((a) => {
                const checked = addonIds.includes(a.id);
                return (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() =>
                      setAddonIds((prev) => (checked ? prev.filter((x) => x !== a.id) : [...prev, a.id]))
                    }
                    aria-pressed={checked}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-[13.5px] font-semibold transition-colors ${
                      checked
                        ? "border-cobalt bg-cobalt/5 text-cobalt dark:border-skyblue dark:text-skyblue"
                        : "border-ink/10 text-ink/75 dark:border-line-dark dark:text-white/75"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] ${checked ? "text-cobalt dark:text-skyblue" : "text-ink/30 dark:text-white/30"}`}
                      aria-hidden
                    >
                      {checked ? "check_box" : "check_box_outline_blank"}
                    </span>
                    {a.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Estimate output — poster-scale number, citron highlight */}
      <div className="pattern-tile mt-5 rounded-2xl border border-cobalt/25 bg-white p-5 dark:border-skyblue/30 dark:bg-panel-dark">
        <div className="flex items-center justify-between gap-2">
          <span className="microlabel text-ink/55 dark:text-white/55">
            {svcName} · {size} zones
          </span>
          <span className="rounded-full bg-cobalt px-2.5 py-0.5 text-[11px] font-bold text-white">{CREW[size]}</span>
        </div>
        <p className="mt-2 font-display text-[34px] leading-tight font-bold tabular-nums text-cobalt dark:text-skyblue">
          {loading ? (
            <span className="text-[20px] text-ink/40 dark:text-white/40">Checking rate card…</span>
          ) : est ? (
            <>
              KES {est.low.toLocaleString()}–{est.high.toLocaleString()}
            </>
          ) : (
            <span className="text-[20px] text-ink/40 dark:text-white/40">Rate not set — ask us</span>
          )}
        </p>
        <p className="mt-1 text-[13px] text-ink/60 dark:text-white/60">
          {est ? "Estimated range. Upfront final quote sent before booking." : "We'll quote this one by hand — WhatsApp us."}
        </p>
        {chosenAddons.length > 0 && (
          <p className="mt-2 text-[12.5px] font-semibold text-cobalt dark:text-skyblue">
            + {chosenAddons.map((a) => a.name).join(", ")}
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={!est}
        onClick={() => {
          if (!est) return;
          prefillQuoteForm({
            serviceId,
            serviceName: svcName,
            sizeBand: size,
            addons: chosenAddons.map((a) => ({ id: a.id, name: a.name })),
            low: est.low,
            high: est.high,
          });
          document.getElementById("quote-form")?.scrollIntoView({ behavior: "smooth" });
        }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-cobalt py-3 text-[14px] font-bold text-white transition-colors hover:bg-cobalt-deep disabled:opacity-50"
      >
        Load this scope into the quote form
        <span className="material-symbols-outlined text-[18px]" aria-hidden>
          arrow_forward
        </span>
      </button>
    </div>
  );
}
