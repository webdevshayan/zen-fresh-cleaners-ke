"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PortalBookingActions({ bookingId }: { bookingId: number }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  return (
    <div className="w-full">
      {!open && (
        <button type="button" onClick={() => setOpen(true)} className="btn-secondary !py-2 !text-[13px]">
          <span className="material-symbols-outlined text-[16px]" aria-hidden>
            event_repeat
          </span>
          Request reschedule
        </button>
      )}
      {open && !done && (
        <div className="w-full space-y-2 rounded-2xl border border-cobalt/30 p-3 dark:border-skyblue/40">
          <textarea
            rows={2}
            placeholder="What date works better? e.g. Friday morning"
            className="input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          {error && <p className="text-[12.5px] font-semibold text-danger">{error}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || !note}
              onClick={async () => {
                setBusy(true);
                setError("");
                const res = await fetch("/api/portal/actions", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "reschedule", booking_id: bookingId, note }),
                });
                const out = await res.json();
                setBusy(false);
                if (out.ok) {
                  setDone(true);
                  router.refresh();
                } else setError(out.error || "Failed");
              }}
              className="btn-primary !py-2 !text-[13px] disabled:opacity-50"
            >
              Send request
            </button>
            <button type="button" onClick={() => setOpen(false)} className="text-[13px] font-bold text-ink/50 dark:text-white/50">
              Cancel
            </button>
          </div>
        </div>
      )}
      {done && <p className="rounded-xl bg-emerald-50 p-2.5 text-[13px] font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">Request sent — we&apos;ll confirm the new window on WhatsApp.</p>}
    </div>
  );
}
