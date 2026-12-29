import { all } from "@/lib/db";
import { getPortalUserId } from "@/lib/session";
import { kes, prettyDate, statusChipClass } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PortalHistoryPage() {
  const userId = (await getPortalUserId())!;
  const client = (await all(
    "SELECT c.id FROM portal_users u JOIN clients c ON c.id = u.client_id WHERE u.id = ?",
    [userId],
  ))[0] as { id: number } | undefined;
  if (!client) return <p className="text-[14px]">Account error.</p>;

  const past = (await all(
    `SELECT b.id, b.date, b.window_start, b.window_end, b.status, b.price_kes, s.name AS service_name,
            COALESCE((SELECT SUM(amount_kes) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid'), 0) AS paid_total,
            (SELECT GROUP_CONCAT(method || ' ' || mpesa_ref, ' · ') FROM payments p2 WHERE p2.booking_id = b.id AND p2.status = 'paid') AS payment_refs
     FROM bookings b JOIN services s ON s.id = b.service_id
     WHERE b.client_id = ? AND (b.status IN ('done','cancelled') OR b.date < date('now'))
     ORDER BY b.date DESC LIMIT 30`,
    [client.id],
  )) as {
    id: number; date: string; window_start: string; window_end: string; status: string;
    price_kes: number | null; service_name: string; paid_total: number; payment_refs: string | null;
  }[];

  // Airbnb-style streak: consecutive weeks with at least one done job
  const doneDates = past.filter((b) => b.status === "done").map((b) => b.date);
  let streak = 0;
  if (doneDates.length) {
    streak = 1;
    const sorted = [...new Set(doneDates)].sort().reverse();
    for (let i = 1; i < Math.min(sorted.length, 12); i++) {
      const prev = new Date(`${sorted[i - 1]}T12:00:00`);
      const cur = new Date(`${sorted[i]}T12:00:00`);
      const days = Math.round((prev.getTime() - cur.getTime()) / 86400000);
      if (days > 0 && days <= 14) streak++;
      else break;
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-[24px] font-semibold">History &amp; receipts</h1>
      {streak >= 2 && (
        <div className="rounded-2xl bg-citron/25 p-3.5 text-[13.5px] font-bold text-amber-800 dark:bg-citron/15 dark:text-citron">
          {streak}-visit streak — thanks for being a regular. Ask about loyalty pricing on WhatsApp.
        </div>
      )}
      {past.length === 0 ? (
        <div className="floating-card p-5 text-[14px] text-ink/60 dark:text-white/60">No past jobs yet — your first clean will appear here with its receipt.</div>
      ) : (
        <ul className="space-y-3">
          {past.map((b) => (
            <li key={b.id} className="floating-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-[18px] font-semibold">{b.service_name}</p>
                  <p className="microlabel text-ink/50 dark:text-white/50">
                    {prettyDate(b.date)} · {b.window_start}–{b.window_end}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold ${statusChipClass(b.status)}`}>{b.status.replace("_", " ")}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="font-display text-[16px] font-semibold tabular-nums">{b.price_kes ? kes(b.price_kes) : "—"}</span>
                {b.paid_total > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[12px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden>
                      receipt_long
                    </span>
                    Receipt · {b.payment_refs || `paid ${kes(b.paid_total)}`}
                  </span>
                ) : (
                  <span className="rounded-full bg-ink/5 px-3 py-1 text-[12px] font-bold text-ink/60 dark:bg-white/10 dark:text-white/60">No payment recorded</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
