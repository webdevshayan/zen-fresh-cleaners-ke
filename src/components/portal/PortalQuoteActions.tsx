"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PortalQuoteActions({ quoteId, defaultAddress }: { quoteId: number; defaultAddress: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({ date: "", window_start: "09:00", window_end: "12:00", address: defaultAddress });
  const router = useRouter();

  return (
    <div className="space-y-3">
      {!open && !done && (
        <button type="button" onClick={() => setOpen(true)} className="btn-primary w-full">
          Approve &amp; book
        </button>
      )}
      {open && !done && (
        <div className="space-y-2.5 rounded-2xl border border-cobalt/30 p-4 dark:border-skyblue/40">
          <p className="text-[13.5px] font-extrabold">Pick your preferred date + arrival window</p>
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-3 flex flex-col gap-1 text-[12px] font-bold">
              Preferred date
              <input type="date" className="input" min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-bold">
              From
              <input type="time" className="input" value={form.window_start} onChange={(e) => setForm({ ...form, window_start: e.target.value })} />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-bold">
              To
              <input type="time" className="input" value={form.window_end} onChange={(e) => setForm({ ...form, window_end: e.target.value })} />
            </label>
            <label className="col-span-3 flex flex-col gap-1 text-[12px] font-bold">
              Address
              <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </label>
          </div>
          {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}
          <button
            type="button"
            disabled={busy || !form.date}
            onClick={async () => {
              setBusy(true);
              setError("");
              const res = await fetch("/api/portal/actions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "book", quote_id: quoteId, ...form }),
              });
              const out = await res.json();
              setBusy(false);
              if (out.ok) {
                setDone(true);
                router.refresh();
              } else setError(out.error || "Failed");
            }}
            className="btn-primary w-full disabled:opacity-50"
          >
            {busy ? "Booking…" : "Confirm booking request"}
          </button>
          <p className="microlabel text-ink/45 dark:text-white/45">We confirm crew + final window on WhatsApp</p>
        </div>
      )}
      {done && (
        <div className="rounded-2xl bg-emerald-50 p-3.5 text-[13.5px] font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
          Booked! See it under <a href="/portal/bookings" className="underline">My booking</a> — confirmation on WhatsApp shortly.
        </div>
      )}
    </div>
  );
}
