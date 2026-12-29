"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BookingActions({
  bookingId,
  status,
  waHref,
  telHref,
}: {
  bookingId: number;
  status: string;
  waHref: string;
  telHref: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/admin/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed");
    else router.refresh();
  }

  return (
    <div className="flex items-center gap-1.5">
      <a href={waHref} target="_blank" rel="noopener noreferrer" title="WhatsApp customer" className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white">
        <span className="material-symbols-outlined text-[15px]" aria-hidden>
          chat
        </span>
      </a>
      <a href={telHref} title="Call customer" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 dark:border-line-dark">
        <span className="material-symbols-outlined text-[15px]" aria-hidden>
          call
        </span>
      </a>
      {status === "confirmed" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ status: "in_progress" })}
          className="rounded-full bg-violet-600 px-2.5 py-1 text-[11.5px] font-bold text-white disabled:opacity-50"
        >
          Start
        </button>
      )}
      {(status === "in_progress" || status === "confirmed") && (
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ status: "done" })}
          className="rounded-full bg-ink px-2.5 py-1 text-[11.5px] font-bold text-white disabled:opacity-50 dark:bg-white dark:text-ink"
        >
          Done
        </button>
      )}
      {status !== "cancelled" && status !== "done" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ status: "cancelled" })}
          className="rounded-full px-2 py-1 text-[11.5px] font-bold text-danger disabled:opacity-50"
        >
          Cancel
        </button>
      )}
      {error && <span className="text-[11px] font-semibold text-danger">{error}</span>}
    </div>
  );
}
