"use client";

import { useEffect, useRef, useState } from "react";
import type { SvcOpt, Prefill } from "./Estimator";

type Status =
  | { kind: "idle" }
  | { kind: "error"; msg: string }
  | { kind: "ok"; ref: string; ackLink: string; waLink: string };

/**
 * Real quote capture (M1): POSTs to /api/quote, persists to the pipeline and shows
 * an on-screen reference ZFC-#### + a WhatsApp acknowledgement link. No fake success:
 * the confirmation only appears if the server actually stored the request.
 */
export default function QuoteForm({ services }: { services: SvcOpt[] }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const estimateRef = useRef<Prefill | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<Prefill>).detail;
      const select = formRef.current?.elements.namedItem("service") as HTMLSelectElement | null;
      if (select) select.value = String(detail.serviceId);
      const msg = formRef.current?.elements.namedItem("message") as HTMLTextAreaElement | null;
      const hasEst = detail.low > 0 || detail.high > 0;
      if (msg) {
        const addonText = detail.addons.length ? ` + Add-ons: ${detail.addons.map((a) => a.name).join(", ")}` : "";
        const estText = hasEst ? ` — estimated KES ${detail.low.toLocaleString()}–${detail.high.toLocaleString()}` : "";
        msg.value = `Calculator scope: ${detail.serviceName} (${detail.sizeBand} Bedrooms/Zones)${addonText}${estText}.`;
      }
      estimateRef.current = detail;
      setFullEstimate(hasEst);
    };
    const pkgHandler = (e: Event) => {
      const slug = (e as CustomEvent<{ slug: string }>).detail.slug;
      const svc = services.find((s) => s.slug === slug);
      if (!svc) return;
      const select = formRef.current?.elements.namedItem("service") as HTMLSelectElement | null;
      if (select) select.value = String(svc.id);
      const msg = formRef.current?.elements.namedItem("message") as HTMLTextAreaElement | null;
      if (msg) msg.value = `Package scope: ${svc.name}`;
      estimateRef.current = null;
      setFullEstimate(false);
    };
    window.addEventListener("zfc:prefill", handler);
    window.addEventListener("zfc:package", pkgHandler);
    return () => {
      window.removeEventListener("zfc:prefill", handler);
      window.removeEventListener("zfc:package", pkgHandler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services]);

  const [fullEstimate, setFullEstimate] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setStatus({ kind: "idle" });
    const f = e.currentTarget;
    const data = new FormData(f);
    const est = estimateRef.current;
    const payload: Record<string, unknown> = {
      name: String(data.get("name") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      service_id: Number(data.get("service")),
      location: String(data.get("location") || "").trim(),
      message: String(data.get("message") || "").trim(),
      consent: data.get("consent") === "on",
      source: "form",
    };
    if (est && fullEstimate) {
      payload.size_band = est.sizeBand;
      payload.addon_ids = est.addons.map((a) => a.id);
      payload.est_low_kes = est.low;
      payload.est_high_kes = est.high;
    }
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const out = await res.json();
      if (!res.ok || !out.ok) {
        setStatus({ kind: "error", msg: out.error || "Something went wrong — please WhatsApp or call 0119 222 333." });
      } else {
        setStatus({
          kind: "ok",
          ref: out.ref,
          ackLink: out.ack_link,
          waLink: out.wa_link,
        });
        f.reset();
        estimateRef.current = null;
        setFullEstimate(false);
        window.zenFreshTrack?.("quote_form_submit", { ref: out.ref });
      }
    } catch {
      setStatus({ kind: "error", msg: "Network error — your request was NOT recorded. Please WhatsApp us instead." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="floating-card flex flex-col gap-4 p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-2 border-b border-ink/10 pb-3 sm:flex-row sm:items-start dark:border-line-dark">
        <div>
          <span id="quote-form" className="microlabel block text-cobalt dark:text-skyblue">
            Free quote
          </span>
          <h3 className="mt-1 font-display text-[24px] font-semibold">Get your clear quote</h3>
          <p className="mt-1 text-[13.5px] text-ink/60 dark:text-white/60">
            A real request lands in our inbox with a reference number — no lost leads, ever.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-citron/25 px-3 py-1 text-[12px] font-bold text-amber-800 dark:text-citron">
          <span className="material-symbols-outlined text-[15px]" aria-hidden>
            bolt
          </span>
          Reply within 3 hrs
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-bold">Your Name</span>
          <input name="name" required maxLength={80} placeholder="e.g. Amina Wanjiku" className="input" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-bold">Phone / WhatsApp</span>
          <input name="phone" type="tel" inputMode="tel" required placeholder="e.g. 07XX XXX XXX" className="input" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-bold">Service Needed</span>
          <select name="service" required className="input" defaultValue="">
            <option value="" disabled>
              Select a service
            </option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-bold">Location in Nairobi</span>
          <input name="location" required maxLength={120} placeholder="e.g. Kilimani, Westlands" className="input" />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-[13.5px] font-bold">Notes (rooms, sofa seats, preferred date)</span>
        <textarea
          name="message"
          rows={3}
          maxLength={1000}
          placeholder="Share bedroom count, sofa seaters, or preferred date."
          className="input"
        />
      </label>

      <div className="flex items-center gap-3 pt-1">
        <input id="consent" name="consent" type="checkbox" required className="h-4 w-4 shrink-0 rounded accent-cobalt" />
        <label htmlFor="consent" className="text-[13.5px] text-ink/70 dark:text-white/70">
          I agree to be contacted by ZEN FRESH CLEANERS KE via phone or WhatsApp regarding this quote request.
        </label>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-cobalt py-3.5 text-[15px] font-bold text-white transition-colors hover:bg-cobalt-deep disabled:opacity-60"
      >
        {submitting ? "Recording your request…" : "Get My Free Quote"}
      </button>

      <div role="status" aria-live="polite">
        {status.kind === "ok" && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-50 p-4 text-[14px] text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
            <p className="font-bold">
              Recorded — your reference is{" "}
              <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[15px] tracking-wide text-cobalt dark:bg-black/30 dark:text-skyblue">
                {status.ref}
              </span>
            </p>
            <p className="mt-1.5">
              Keep this reference. We&apos;ll send your clear quote shortly — tap below to continue on WhatsApp:
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={status.ackLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-[13px] font-bold text-white"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden>
                  chat
                </span>
                Acknowledge on WhatsApp
              </a>
              <a
                href={status.waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/50 px-4 py-2 text-[13px] font-bold text-emerald-800 dark:text-emerald-200"
              >
                Add details to the chat
              </a>
            </div>
          </div>
        )}
        {status.kind === "error" && (
          <div className="rounded-2xl border border-danger/40 bg-red-50 p-4 text-[14px] font-semibold text-danger dark:bg-danger/10">
            {status.msg}
          </div>
        )}
      </div>
    </form>
  );
}
