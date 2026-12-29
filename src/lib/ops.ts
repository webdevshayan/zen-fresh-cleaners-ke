import { all, one, run } from "./db";
import { normalizePhone } from "./phone";
import { addDays, todayISO } from "./format";
import { logNotification, tBookingConfirmed } from "./notify";
import { waLink } from "./phone";

export type BookingRow = {
  id: number;
  quote_id: number | null;
  client_id: number;
  service_id: number;
  address: string;
  area_id: number | null;
  date: string;
  window_start: string;
  window_end: string;
  crew_id: number | null;
  status: string;
  price_kes: number | null;
  notes: string;
  recurring_id: number | null;
  created_at: string;
  updated_at: string;
};

export type QuoteRow = {
  id: number;
  ref: string;
  client_id: number | null;
  name: string;
  phone: string;
  service_id: number;
  size_band: string;
  addons: string;
  est_low_kes: number | null;
  est_high_kes: number | null;
  final_kes: number | null;
  area_id: number | null;
  location_text: string;
  message: string;
  source: string;
  status: string;
  consent: number;
  created_at: string;
  decided_at: string | null;
};

export type ClientRow = {
  id: number;
  name: string;
  phone: string;
  alt_phone: string | null;
  email: string | null;
  default_area_id: number | null;
  address: string;
  notes: string;
  whatsapp_opt_in: number;
  created_at: string;
};

/** Recognize a returning customer by normalized phone (M6: client recognition). */
export async function findOrCreateClient(name: string, phoneInput: string, address = "", areaId: number | null = null): Promise<ClientRow> {
  const phone = normalizePhone(phoneInput);
  if (!phone) throw new Error("INVALID_PHONE");
  const existing = await one<ClientRow>("SELECT * FROM clients WHERE phone = ?", [phone]);
  if (existing) return existing;
  await run(
    "INSERT INTO clients (name, phone, address, default_area_id) VALUES (?, ?, ?, ?)",
    [name, phone, address, areaId],
  );
  const created = await one<ClientRow>("SELECT * FROM clients WHERE phone = ?", [phone]);
  return created!;
}

export function windowsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Double-booking prevention (server-side): a crew cannot hold two bookings that
 * overlap in time on the same date. Returns conflicting booking or null.
 */
export async function findCrewConflict(
  crewId: number,
  date: string,
  windowStart: string,
  windowEnd: string,
  excludeBookingId?: number,
): Promise<BookingRow | null> {
  const rows = await all<BookingRow>(
    `SELECT * FROM bookings
     WHERE crew_id = ? AND date = ? AND status IN ('confirmed','in_progress')`,
    [crewId, date],
  );
  return (
    rows.find(
      (b) =>
        b.id !== excludeBookingId &&
        windowsOverlap(windowStart, windowEnd, b.window_start, b.window_end),
    ) ?? null
  );
}

export async function logStatus(entity: string, entityId: number, from: string | null, to: string, note = "") {
  await run("INSERT INTO status_events (entity, entity_id, from_status, to_status, note) VALUES (?, ?, ?, ?, ?)", [
    entity,
    entityId,
    from,
    to,
    note,
  ]);
}

export type CreateBookingInput = {
  quote_id?: number | null;
  client_id: number;
  service_id: number;
  address: string;
  area_id?: number | null;
  date: string;
  window_start: string;
  window_end: string;
  crew_id?: number | null;
  price_kes?: number | null;
  notes?: string;
  status?: string;
  recurring_id?: number | null;
};

/** Create a booking; throws CREW_CONFLICT with the conflicting window if double-booked. */
export async function createBooking(input: CreateBookingInput): Promise<BookingRow> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("INVALID_DATE");
  if (!/^\d{2}:\d{2}$/.test(input.window_start) || !/^\d{2}:\d{2}$/.test(input.window_end)) throw new Error("INVALID_WINDOW");
  if (input.window_start >= input.window_end) throw new Error("INVALID_WINDOW");
  if (input.crew_id) {
    const conflict = await findCrewConflict(input.crew_id, input.date, input.window_start, input.window_end);
    if (conflict) {
      const err = new Error("CREW_CONFLICT") as Error & { conflict?: BookingRow };
      err.conflict = conflict;
      throw err;
    }
  }
  await run(
    `INSERT INTO bookings (quote_id, client_id, service_id, address, area_id, date, window_start, window_end, crew_id, status, price_kes, notes, recurring_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.quote_id ?? null,
      input.client_id,
      input.service_id,
      input.address,
      input.area_id ?? null,
      input.date,
      input.window_start,
      input.window_end,
      input.crew_id ?? null,
      input.status ?? "confirmed",
      input.price_kes ?? null,
      input.notes ?? "",
      input.recurring_id ?? null,
    ],
  );
  const b = (await one<BookingRow>(
    "SELECT * FROM bookings WHERE client_id = ? AND date = ? ORDER BY id DESC LIMIT 1",
    [input.client_id, input.date],
  ))!;
  await logStatus("booking", b.id, null, b.status);
  return b;
}

/** Booking confirmation message + WhatsApp deep link logged as a notification. */
export async function sendBookingConfirmation(bookingId: number): Promise<string | null> {
  const row = await one<{
    id: number; status: string; date: string; window_start: string; window_end: string; address: string;
    client_name: string; client_phone: string; whatsapp_opt_in: number; service_name: string; crew_name: string | null;
  }>(
    `SELECT b.id, b.status, b.date, b.window_start, b.window_end, b.address,
            c.name AS client_name, c.phone AS client_phone, c.whatsapp_opt_in,
            s.name AS service_name, cr.name AS crew_name
     FROM bookings b
     JOIN clients c ON c.id = b.client_id
     JOIN services s ON s.id = b.service_id
     LEFT JOIN crews cr ON cr.id = b.crew_id
     WHERE b.id = ?`,
    [bookingId],
  );
  if (!row || !row.whatsapp_opt_in) return null;
  const body = tBookingConfirmed(
    row.client_name,
    row.service_name,
    `${row.date} (${row.window_start}–${row.window_end})`.replace(/–.*$/, (m) => m),
    `${row.window_start}–${row.window_end}`,
    row.crew_name || "Zen Fresh crew",
    row.address,
  );
  await logNotification({
    to_phone: row.client_phone,
    template: "booking_confirmed",
    related_type: "booking",
    related_id: bookingId,
    body,
  });
  return waLink(row.client_phone, body);
}

/** Payments roll-up for a booking: due | deposit_paid | paid (+ booked price). */
export async function bookingPaymentState(bookingId: number): Promise<{ price: number | null; paid: number; state: string }> {
  const b = await one<{ price_kes: number | null }>("SELECT price_kes FROM bookings WHERE id = ?", [bookingId]);
  const paidRows = await all<{ total: number }>(
    "SELECT COALESCE(SUM(amount_kes),0) AS total FROM payments WHERE booking_id = ? AND status = 'paid'",
    [bookingId],
  );
  const paid = paidRows[0]?.total ?? 0;
  const price = b?.price_kes ?? null;
  let state = "due";
  if (price !== null && paid >= price && price > 0) state = "paid";
  else if (paid > 0) state = "deposit_paid";
  return { price, paid, state };
}

/**
 * M6: recurring jobs auto-generate the next visits (up to 14 days ahead).
 * Called on admin Today/Calendar loads so visits appear on the calendar by themselves.
 */
export async function ensureUpcomingRecurring(horizonDays = 14): Promise<number> {
  const rules = await all<{
    id: number; client_id: number; service_id: number; address: string; area_id: number | null;
    weekdays: string; window_start: string; window_end: string; price_kes: number | null;
    next_date: string | null; crew_id: number | null; cadence: string;
  }>("SELECT * FROM recurring_jobs WHERE active = 1");
  const today = todayISO();
  const horizon = addDays(today, horizonDays);
  let created = 0;

  for (const r of rules) {
    let weekdays: number[] = [];
    try {
      weekdays = JSON.parse(r.weekdays);
    } catch {
      weekdays = [];
    }
    if (!weekdays.length) continue;
    const step = r.cadence === "biweekly" ? 14 : r.cadence === "monthly" ? 28 : 7;

    // First occurrence: next matching weekday on/after the stored next_date (or today).
    let cursor = r.next_date && r.next_date >= today ? r.next_date : today;
    for (let guard = 0; guard < 30; guard++) {
      const dow = new Date(`${cursor}T12:00:00`).getDay();
      if (weekdays.includes(dow)) break;
      cursor = addDays(cursor, 1);
    }

    // Generate up to 2 occurrences inside the horizon, spaced by the cadence step.
    for (let i = 0; i < 2; i++) {
      const date = addDays(cursor, i * step);
      if (date > horizon) break;
      const exists = await one<{ id: number }>(
        "SELECT id FROM bookings WHERE recurring_id = ? AND date = ?",
        [r.id, date],
      );
      if (!exists) {
        try {
          await createBooking({
            client_id: r.client_id,
            service_id: r.service_id,
            address: r.address,
            area_id: r.area_id,
            date,
            window_start: r.window_start,
            window_end: r.window_end,
            crew_id: r.crew_id,
            price_kes: r.price_kes,
            status: "confirmed",
            notes: `Recurring job #${r.id} (${r.cadence})`,
            recurring_id: r.id,
          });
          created++;
        } catch {
          // Crew conflict on an auto-generated visit: leave for manual reschedule.
        }
      }
    }
    await run("UPDATE recurring_jobs SET next_date = ? WHERE id = ?", [addDays(cursor, step), r.id]);
  }
  return created;
}
