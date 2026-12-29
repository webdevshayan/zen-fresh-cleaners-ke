import { all } from "@/lib/db";
import { bookingPaymentState } from "@/lib/ops";
import { addDays, todayISO, weekStart, kes } from "@/lib/format";
import MoneyBoard, { type MoneyBooking } from "@/components/admin/MoneyBoard";

export const dynamic = "force-dynamic";

export default async function MoneyPage() {
  const today = todayISO();
  const ws = weekStart(today);
  const we = addDays(ws, 7);

  const weekPayments = (await all<{ amount_kes: number; method: string; kind: string; mpesa_ref: string; paid_at: string; client_name: string; service_name: string; booking_id: number }>(
    `SELECT p.amount_kes, p.method, p.kind, p.mpesa_ref, p.paid_at, c.name AS client_name, s.name AS service_name, p.booking_id
     FROM payments p
     JOIN clients c ON c.id = p.client_id
     JOIN bookings b ON b.id = p.booking_id
     JOIN services s ON s.id = b.service_id
     WHERE p.paid_at >= ? AND p.paid_at < ? AND p.status = 'paid'
     ORDER BY p.paid_at DESC`,
    [`${ws} 00:00:00`, `${we} 00:00:00`],
  )) as { amount_kes: number; method: string; kind: string; mpesa_ref: string; paid_at: string; client_name: string; service_name: string; booking_id: number }[];

  const collected = weekPayments.reduce((s, p) => s + p.amount_kes, 0);
  const mpesa = weekPayments.filter((p) => p.method.startsWith("mpesa")).reduce((s, p) => s + p.amount_kes, 0);
  const cash = collected - mpesa;

  // Outstanding: bookings with a price and not fully paid, most recent first
  const openBookings = (await all<MoneyBooking>(
    `SELECT b.id, b.date, b.price_kes, b.status, b.address, c.name AS client_name, c.phone AS client_phone,
            c.whatsapp_opt_in, s.name AS service_name, cr.name AS crew_name,
            COALESCE((SELECT SUM(amount_kes) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid'), 0) AS paid_total
     FROM bookings b
     JOIN clients c ON c.id = b.client_id
     JOIN services s ON s.id = b.service_id
     LEFT JOIN crews cr ON cr.id = b.crew_id
     WHERE b.price_kes IS NOT NULL AND b.status IN ('confirmed','in_progress','done')
     ORDER BY b.date DESC LIMIT 50`,
  )) as MoneyBooking[];
  const outstanding = openBookings.filter((b) => b.paid_total < (b.price_kes ?? 0));

  const depositsHeld = outstanding.filter((b) => b.paid_total > 0).reduce((s, b) => s + b.paid_total, 0);

  return (
    <MoneyBoard
      collected={collected}
      mpesa={mpesa}
      cash={cash}
      depositsHeld={depositsHeld}
      payments={weekPayments}
      outstanding={outstanding}
      weekLabel={`${ws} → ${addDays(ws, 6)}`}
    />
  );
}
