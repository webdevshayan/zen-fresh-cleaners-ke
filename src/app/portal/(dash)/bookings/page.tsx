import { all } from "@/lib/db";
import { getPortalUserId } from "@/lib/session";
import { bookingPaymentState } from "@/lib/ops";
import { kes, prettyDate, statusChipClass } from "@/lib/format";
import PortalBookingActions from "@/components/portal/PortalBookingActions";

export const dynamic = "force-dynamic";

export default async function PortalBookingsPage() {
  const userId = (await getPortalUserId())!;
  const client = (await all(
    "SELECT c.id, c.name, c.address FROM portal_users u JOIN clients c ON c.id = u.client_id WHERE u.id = ?",
    [userId],
  ))[0] as { id: number; name: string; address: string } | undefined;
  if (!client) return <p className="text-[14px]">Account error.</p>;

  const upcoming = (await all(
    `SELECT b.id, b.date, b.window_start, b.window_end, b.status, b.price_kes, b.address, b.notes,
            s.name AS service_name, cr.name AS crew_name
     FROM bookings b JOIN services s ON s.id = b.service_id LEFT JOIN crews cr ON cr.id = b.crew_id
     WHERE b.client_id = ? AND b.date >= date('now') AND b.status IN ('confirmed','in_progress')
     ORDER BY b.date, b.window_start LIMIT 5`,
    [client.id],
  )) as {
    id: number; date: string; window_start: string; window_end: string; status: string;
    price_kes: number | null; address: string; notes: string; service_name: string; crew_name: string | null;
  }[];

  const payStates = await Promise.all(upcoming.map((b) => bookingPaymentState(b.id)));

  return (
    <div className="space-y-4">
      <h1 className="font-display text-[24px] font-semibold">My bookings</h1>
      {upcoming.length === 0 ? (
        <div className="floating-card p-5 text-[14px] text-ink/60 dark:text-white/60">
          No upcoming cleaning scheduled. Approve your quote on the <a href="/portal/quote" className="font-bold text-cobalt dark:text-skyblue">My quote</a> tab, or WhatsApp{" "}
          <a href="https://wa.me/254119222333" className="font-bold text-emerald-700">0119 222 333</a> to book.
        </div>
      ) : (
        upcoming.map((b, i) => (
          <div key={b.id} className="floating-card space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="microlabel text-cobalt dark:text-skyblue">{b.service_name}</p>
                <p className="font-display text-[20px] font-semibold">{prettyDate(b.date)}</p>
                <p className="font-mono text-[13px] tabular-nums text-ink/60 dark:text-white/60">
                  {b.window_start}–{b.window_end} arrival window
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold ${statusChipClass(b.status)}`}>{b.status.replace("_", " ")}</span>
            </div>
            <div className="rounded-xl bg-cream-deep/70 p-3 text-[13.5px] dark:bg-black/20">
              <p>
                <b>Crew:</b> {b.crew_name ?? "Being assigned — we'll confirm shortly"}
              </p>
              <p>
                <b>Address:</b> {b.address || client.address || "(to confirm)"}
              </p>
              {b.notes && <p className="mt-1 text-ink/60 dark:text-white/60">{b.notes}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${
                  payStates[i].state === "paid"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : payStates[i].state === "deposit_paid"
                      ? "bg-citron/30 text-amber-800 dark:bg-citron/20 dark:text-citron"
                      : "bg-danger/10 text-danger dark:bg-danger/25 dark:text-red-300"
                }`}
              >
                {payStates[i].state === "paid"
                  ? "Fully paid"
                  : payStates[i].state === "deposit_paid"
                    ? `Deposit ${kes(payStates[i].paid)} paid`
                    : payStates[i].price
                      ? `${kes(payStates[i].price)} due`
                      : "Pay after quote confirmation"}
              </span>
              {payStates[i].state !== "paid" && payStates[i].price && (
                <div className="rounded-xl border border-cobalt/30 px-3 py-1.5 text-[12.5px] font-semibold text-cobalt dark:border-skyblue/40 dark:text-skyblue">
                  M-Pesa to 0119 222 333 (send money) or Ask Till 123456 — we record your reference and it shows in History.
                </div>
              )}
              <PortalBookingActions bookingId={b.id} />
            </div>
          </div>
        ))
      )}
      <p className="microlabel text-ink/40 dark:text-white/40">Need a change? Tap Request reschedule — our dispatch gets it instantly.</p>
    </div>
  );
}
