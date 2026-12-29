import { all } from "@/lib/db";
import { ensureUpcomingRecurring, bookingPaymentState } from "@/lib/ops";
import { prettyDate, todayISO, addDays, kes, statusChipClass } from "@/lib/format";
import { waLink } from "@/lib/phone";
import BookingActions from "@/components/admin/BookingActions";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  date: string; window_start: string; window_end: string; status: string;
  price_kes: number | null; address: string; notes: string;
  client_name: string; client_phone: string; service_name: string;
  crew_name: string | null; area_name: string | null;
};

export default async function TodayPage() {
  // M6 tick: recurring Airbnb/office jobs auto-create their next visits.
  const autoCreated = await ensureUpcomingRecurring();
  const today = todayISO();
  const weekEnd = addDays(today, 7);

  const rows = (await all<Row>(
    `SELECT b.id, b.date, b.window_start, b.window_end, b.status, b.price_kes, b.address, b.notes,
            c.name AS client_name, c.phone AS client_phone, s.name AS service_name,
            cr.name AS crew_name, a.name AS area_name
     FROM bookings b
     JOIN clients c ON c.id = b.client_id
     JOIN services s ON s.id = b.service_id
     LEFT JOIN crews cr ON cr.id = b.crew_id
     LEFT JOIN areas a ON a.id = b.area_id
     WHERE b.date = ? AND b.status IN ('confirmed','in_progress')
     ORDER BY b.window_start`,
    [today],
  )) as Row[];

  // Payment status per booking (due / deposit_paid / paid)
  const payStates = await Promise.all(rows.map((r) => bookingPaymentState(r.id)));

  // Alerts
  const staleQuoted = (await all<{ id: number; ref: string; name: string; created_at: string }>(
    `SELECT id, ref, name, created_at FROM quotes WHERE status = 'quoted' AND decided_at <= datetime('now', '-1 day') ORDER BY decided_at LIMIT 10`,
  )) as { id: number; ref: string; name: string; created_at: string }[];
  const staleNew = (await all<{ id: number; ref: string; name: string; created_at: string }>(
    `SELECT id, ref, name, created_at FROM quotes WHERE status = 'new' AND created_at <= datetime('now', '-12 hours') ORDER BY created_at LIMIT 10`,
  )) as { id: number; ref: string; name: string; created_at: string }[];
  const rescheduleRequests = (await all<{ id: number; related_id: number; body: string; sent_at: string }>(
    `SELECT id, related_id, body, sent_at FROM notifications WHERE template = 'reschedule_request' ORDER BY id DESC LIMIT 5`,
  )) as { id: number; related_id: number; body: string; sent_at: string }[];
  const unpaidUpcoming = (await all<{ id: number; date: string; price_kes: number | null; client_name: string }>(
    `SELECT b.id, b.date, b.price_kes, c.name AS client_name
     FROM bookings b JOIN clients c ON c.id = b.client_id
     WHERE b.date > ? AND b.date < ? AND b.price_kes IS NOT NULL AND b.status = 'confirmed'`,
    [today, weekEnd],
  )) as { id: number; date: string; price_kes: number | null; client_name: string }[];
  const unpaidUpcomingStates = await Promise.all(
    unpaidUpcoming.map(async (b) => ({ b, state: (await bookingPaymentState(b.id)).state })),
  );
  const unpaidList = unpaidUpcomingStates.filter((x) => x.state !== "paid");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="microlabel text-cobalt dark:text-skyblue">{prettyDate(today)} · Dispatch overview</p>
          <h1 className="font-display text-[26px] font-semibold md:text-[30px]">Today</h1>
        </div>
        {autoCreated > 0 && (
          <span className="rounded-full bg-citron/25 px-3 py-1.5 text-[12px] font-bold text-amber-800 dark:text-citron">
            +{autoCreated} recurring visit{autoCreated > 1 ? "s" : ""} auto-created
          </span>
        )}
      </div>

      {/* Alerts row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <AlertCard
          tone={staleNew.length ? "warn" : "ok"}
          title={`${staleNew.length} new lead${staleNew.length === 1 ? "" : "s"} >12h old`}
          detail={staleNew.slice(0, 3).map((q) => `${q.ref} — ${q.name}`).join(" · ")}
          href="/admin/leads"
        />
        <AlertCard
          tone={staleQuoted.length ? "warn" : "ok"}
          title={`${staleQuoted.length} quote${staleQuoted.length === 1 ? "" : "s"} awaiting reply >24h`}
          detail={staleQuoted.slice(0, 3).map((q) => `${q.ref} — ${q.name}`).join(" · ")}
          href="/admin/leads"
        />
        <AlertCard
          tone={unpaidList.length ? "danger" : "ok"}
          title={`${unpaidList.length} upcoming job${unpaidList.length === 1 ? "" : "s"} unpaid`}
          detail={unpaidList.slice(0, 3).map((x) => `${x.b.client_name} (${x.b.date})`).join(" · ")}
          href="/admin/money"
        />
      </div>
      {rescheduleRequests.length > 0 && (
        <div className="rounded-2xl border border-citron/60 bg-citron/10 p-4">
          <p className="text-[13px] font-extrabold text-amber-800 dark:text-citron">Reschedule requests</p>
          <ul className="mt-1.5 space-y-1">
            {rescheduleRequests.map((r) => (
              <li key={r.id} className="text-[13px] text-ink/75 dark:text-white/75">
                Booking #{r.related_id}: {r.body}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Today timeline */}
      <section className="floating-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">Today&apos;s jobs</h2>
          <span className="microlabel text-ink/50 dark:text-white/50">{rows.length} scheduled</span>
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-6 text-[14px] text-ink/50 dark:text-white/50">Nothing scheduled today. Check the <Link className="font-bold text-cobalt dark:text-skyblue" href="/admin/calendar">calendar</Link>.</p>
        ) : (
          <ol className="divide-y divide-ink/8 dark:divide-line-dark">
            {rows.map((r, i) => (
              <li key={r.id} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                <div className="w-24 shrink-0">
                  <p className="font-mono text-[13px] font-semibold tabular-nums">
                    {r.window_start}–{r.window_end}
                  </p>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${statusChipClass(r.status)}`}>{r.status.replace("_", " ")}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-extrabold">
                    {r.client_name} · <span className="font-bold text-ink/60 dark:text-white/60">{r.service_name}</span>
                  </p>
                  <p className="microlabel mt-0.5 text-ink/50 dark:text-white/50">
                    {r.area_name ?? "—"} · {r.crew_name ?? "No crew yet"} · {r.address}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold ${payStates[i].state === "paid" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : payStates[i].state === "deposit_paid" ? "bg-citron/30 text-amber-800 dark:bg-citron/20 dark:text-citron" : "bg-danger/10 text-danger dark:bg-danger/25 dark:text-red-300"}`}>
                    {payStates[i].state === "paid" ? "Paid" : payStates[i].state === "deposit_paid" ? `Deposit ${kes(payStates[i].paid)}` : kes(payStates[i].price) + " due"}
                  </span>
                  <BookingActions
                    bookingId={r.id}
                    status={r.status}
                    waHref={waLink(r.client_phone, `Hi ${r.client_name}, about your cleaning today (${r.window_start}–${r.window_end})…`)}
                    telHref={`tel:${r.client_phone}`}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <p className="microlabel text-ink/40 dark:text-white/40">Recurring jobs regenerate automatically · conflicts are blocked server-side</p>
    </div>
  );
}

function AlertCard({ tone, title, detail, href }: { tone: "ok" | "warn" | "danger"; title: string; detail: string; href: string }) {
  const border = tone === "danger" ? "border-danger/50" : tone === "warn" ? "border-citron/60" : "border-ink/10 dark:border-line-dark";
  return (
    <Link href={href} className={`floating-card block border ${border} p-3.5 transition-transform hover:scale-[1.01]`}>
      <p className="text-[13.5px] font-extrabold">{title}</p>
      <p className="mt-1 truncate text-[12.5px] text-ink/55 dark:text-white/55">{detail || "All clear"}</p>
    </Link>
  );
}
