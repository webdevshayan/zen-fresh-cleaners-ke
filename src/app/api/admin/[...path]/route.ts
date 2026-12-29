import { NextRequest, NextResponse } from "next/server";
import { all, one, run } from "@/lib/db";
import { getAdminId } from "@/lib/session";
import { normalizePhone, waLink } from "@/lib/phone";
import { logNotification, tQuoteSent, tReceipt } from "@/lib/notify";
import { bookingPaymentState, createBooking, ensureUpcomingRecurring, findCrewConflict, logStatus } from "@/lib/ops";
import { kes } from "@/lib/format";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

const json = (data: Record<string, unknown>, status = 200) => NextResponse.json(data, { status });

function bad(msg: string, status = 400) {
  return json({ ok: false, error: msg }, status);
}

const num = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const str = (v: unknown, max = 300): string => String(v ?? "").trim().slice(0, max);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

async function guard(): Promise<NextResponse | null> {
  const adminId = await getAdminId();
  if (!adminId) return bad("Unauthorized", 401);
  return null;
}

/* ---------------------------------- POST ---------------------------------- */

export async function POST(req: NextRequest, ctx: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const { path } = await ctx.params;
  const seg = path.join("/");
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("Invalid JSON body");
  }

  /* Manual lead log (WhatsApp/phone/Instagram-originated) */
  if (seg === "leads") {
    const name = str(body.name, 80);
    const phone = normalizePhone(str(body.phone, 40));
    const serviceId = num(body.service_id);
    if (name.length < 2 || !phone || !serviceId) return bad("Name, valid Kenyan phone and service are required.");
    const svc = await one("SELECT id FROM services WHERE id = ? AND active = 1", [serviceId]);
    if (!svc) return bad("Unknown service.");
    const source = ["whatsapp", "phone", "instagram", "walk_in", "form"].includes(String(body.source)) ? String(body.source) : "whatsapp";
    const client = await one<{ id: number }>("SELECT id FROM clients WHERE phone = ?", [phone]);
    if (!client) await run("INSERT INTO clients (name, phone) VALUES (?, ?)", [name, phone]);
    const cRow = client ?? (await one<{ id: number }>("SELECT id FROM clients WHERE phone = ?", [phone]));
    let ref = "";
    for (let i = 0; i < 20; i++) {
      ref = `ZFC-${Math.floor(1000 + Math.random() * 9000)}`;
      if (!(await one("SELECT id FROM quotes WHERE ref = ?", [ref]))) break;
    }
    await run(
      `INSERT INTO quotes (ref, client_id, name, phone, service_id, location_text, message, source, status, consent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', 1)`,
      [ref, cRow?.id ?? null, name, phone, serviceId, str(body.location, 160), str(body.message, 1000), source],
    );
    const q = await one<{ id: number }>("SELECT id FROM quotes WHERE ref = ?", [ref]);
    await logNotification({ to_phone: phone, template: "quote_ack", related_type: "quote", related_id: q?.id ?? null, body: `Lead logged from ${source}. Reference ${ref}.` });
    return json({ ok: true, ref });
  }

  /* Create booking (from a won quote or standalone) — server-side conflict check */
  if (seg === "bookings") {
    const clientId = num(body.client_id);
    const serviceId = num(body.service_id);
    const date = str(body.date, 10);
    const ws = str(body.window_start, 5);
    const we = str(body.window_end, 5);
    const address = str(body.address, 300);
    if (!clientId || !serviceId || !DATE_RE.test(date) || !TIME_RE.test(ws) || !TIME_RE.test(we) || !address) {
      return bad("client, service, valid date (YYYY-MM-DD), window times and address are required.");
    }
    if (ws >= we) return bad("Arrival window end must be after start.");
    const client = await one("SELECT id FROM clients WHERE id = ?", [clientId]);
    if (!client) return bad("Unknown client.");
    const crewId = num(body.crew_id);
    if (crewId && !(await one("SELECT id FROM crews WHERE id = ? AND active = 1", [crewId]))) return bad("Unknown crew.");

    const quoteId = num(body.quote_id);
    try {
      const booking = await createBooking({
        quote_id: quoteId,
        client_id: clientId,
        service_id: serviceId,
        address,
        area_id: num(body.area_id),
        date,
        window_start: ws,
        window_end: we,
        crew_id: crewId,
        price_kes: num(body.price_kes),
        notes: str(body.notes, 500),
        status: "confirmed",
      });
      let waConfirm: string | null = null;
      if (booking) {
        waConfirm = await import("@/lib/ops").then((m) => m.sendBookingConfirmation(booking.id));
      }
      if (quoteId) {
        const q = await one<{ status: string }>("SELECT status FROM quotes WHERE id = ?", [quoteId]);
        if (q && q.status !== "booked") {
          await run("UPDATE quotes SET status = 'booked', decided_at = datetime('now') WHERE id = ?", [quoteId]);
          await logStatus("quote", quoteId, q.status, "booked", `Booking #${booking.id}`);
        }
      }
      return json({ ok: true, booking_id: booking.id, conflict: null, wa_confirm: waConfirm });
    } catch (e) {
      const err = e as Error & { conflict?: { window_start: string; window_end: string; date: string } };
      if (err.message === "CREW_CONFLICT" && err.conflict) {
        return json(
          {
            ok: false,
            error: `Crew already booked ${err.conflict.date} ${err.conflict.window_start}–${err.conflict.window_end}. Pick another crew or window.`,
            conflict: err.conflict,
          },
          409,
        );
      }
      if (err.message === "INVALID_DATE" || err.message === "INVALID_WINDOW") return bad("Invalid date or window.");
      throw err;
    }
  }

  /* Record a payment (M-Pesa/cash) + receipt notification (M5) */
  if (seg === "payments") {
    const bookingId = num(body.booking_id);
    const amount = num(body.amount_kes);
    const method = String(body.method ?? "");
    if (!bookingId || !amount) return bad("Booking and amount are required.");
    if (!["mpesa_till", "mpesa_send", "cash"].includes(method)) return bad("Method must be mpesa_till, mpesa_send or cash.");
    const booking = await one<{ id: number; client_id: number; address: string }>("SELECT id, client_id, address FROM bookings WHERE id = ?", [bookingId]);
    if (!booking) return bad("Unknown booking.");
    const svc = await one<{ name: string }>(
      "SELECT s.name FROM bookings b JOIN services s ON s.id = b.service_id WHERE b.id = ?",
      [bookingId],
    );
    const mpesaRef = str(body.mpesa_ref, 30).toUpperCase();
    if (method !== "cash" && mpesaRef.length < 4) return bad("Enter the M-Pesa confirmation code (e.g. SBX1234XYZ).");
    const kind = ["deposit", "full"].includes(String(body.kind)) ? String(body.kind) : amount >= (num(body.price_kes) ?? 0) ? "full" : "deposit";
    await run(
      "INSERT INTO payments (booking_id, client_id, amount_kes, kind, method, mpesa_ref, status, receipt_sent) VALUES (?, ?, ?, ?, ?, ?, 'paid', 1)",
      [bookingId, booking.client_id, amount, kind, method, mpesaRef],
    );
    const client = await one<{ name: string; phone: string; whatsapp_opt_in: number }>("SELECT name, phone, whatsapp_opt_in FROM clients WHERE id = ?", [booking.client_id]);
    let waReceipt: string | null = null;
    if (client && client.whatsapp_opt_in) {
      const bodyText = tReceipt(kes(amount), svc?.name ?? "cleaning", mpesaRef || "CASH");
      await logNotification({ to_phone: client.phone, template: "payment_receipt", related_type: "booking", related_id: bookingId, body: bodyText });
      waReceipt = waLink(client.phone, bodyText);
    }
    const state = await bookingPaymentState(bookingId);
    return json({ ok: true, payment_state: state.state, paid_total: state.paid, wa_receipt: waReceipt });
  }

  /* Clients */
  if (seg === "clients") {
    const name = str(body.name, 80);
    const phone = normalizePhone(str(body.phone, 40));
    if (name.length < 2 || !phone) return bad("Name and a valid Kenyan phone are required.");
    if (await one("SELECT id FROM clients WHERE phone = ?", [phone])) return bad("A client with this phone already exists.", 409);
    await run(
      "INSERT INTO clients (name, phone, email, address, notes, default_area_id, whatsapp_opt_in) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [name, phone, str(body.email, 120) || null, str(body.address, 300), str(body.notes, 500), num(body.default_area_id), body.whatsapp_opt_in === false ? 0 : 1],
    );
    return json({ ok: true });
  }

  /* Recurring jobs — create + auto-generate the next visits */
  if (seg === "recurring") {
    const clientId = num(body.client_id);
    const serviceId = num(body.service_id);
    const address = str(body.address, 300);
    const weekdays = Array.isArray(body.weekdays) ? (body.weekdays as unknown[]).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [];
    const ws = str(body.window_start, 5) || "09:00";
    const we = str(body.window_end, 5) || "12:00";
    if (!clientId || !serviceId || !address || !weekdays.length) return bad("Client, service, address and weekdays are required.");
    if (!TIME_RE.test(ws) || !TIME_RE.test(we) || ws >= we) return bad("Arrival window must be HH:MM with end after start.");
    const cadence = ["weekly", "biweekly", "monthly"].includes(String(body.cadence)) ? String(body.cadence) : "weekly";
    await run(
      `INSERT INTO recurring_jobs (client_id, service_id, address, area_id, cadence, weekdays, window_start, window_end, price_kes, next_date, crew_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        clientId,
        serviceId,
        address,
        num(body.area_id),
        cadence,
        JSON.stringify([...new Set(weekdays)].sort()),
        ws,
        we,
        num(body.price_kes),
        str(body.start_date, 10) || null,
        num(body.crew_id),
      ],
    );
    const rule = await one<{ id: number }>("SELECT id FROM recurring_jobs WHERE client_id = ? ORDER BY id DESC LIMIT 1", [clientId]);
    const created = await ensureUpcomingRecurring();
    return json({ ok: true, recurring_id: rule?.id, bookings_generated: created });
  }

  /* Rate card upsert (M2 — admin-editable prices, no deploys) */
  if (seg === "rates") {
    const serviceId = num(body.service_id);
    const sizeBand = str(body.size_band, 8);
    const low = num(body.low_kes);
    const high = num(body.high_kes);
    if (!serviceId || !["1–2", "3–4", "5+"].includes(sizeBand) || !low || !high || high < low) {
      return bad("service, size band and a low≤high KES range are required.");
    }
    const existing = await one("SELECT id FROM rate_items WHERE service_id = ? AND size_band = ?", [serviceId, sizeBand]);
    if (existing) {
      await run("UPDATE rate_items SET low_kes = ?, high_kes = ? WHERE id = ?", [low, high, (existing as { id: number }).id]);
    } else {
      await run("INSERT INTO rate_items (service_id, size_band, low_kes, high_kes) VALUES (?, ?, ?, ?)", [serviceId, sizeBand, low, high]);
    }
    return json({ ok: true });
  }

  /* Add-ons */
  if (seg === "addons") {
    const name = str(body.name, 80);
    const low = num(body.price_low_kes) ?? 0;
    const high = num(body.price_high_kes) ?? low;
    if (name.length < 2) return bad("Add-on name required.");
    if (high < low) return bad("High price must be ≥ low.");
    await run(
      "INSERT INTO addons (service_id, name, price_low_kes, price_high_kes, active) VALUES (?, ?, ?, ?, 1)",
      [num(body.service_id), name, low, high],
    );
    return json({ ok: true });
  }

  /* Crews */
  if (seg === "crews") {
    const name = str(body.name, 80);
    if (name.length < 2) return bad("Crew name required.");
    const members = Array.isArray(body.members) ? body.members.map((m) => str(m, 60)).filter(Boolean) : [];
    await run("INSERT INTO crews (name, phone, members) VALUES (?, ?, ?)", [name, str(body.phone, 40), JSON.stringify(members)]);
    return json({ ok: true });
  }

  /* Settings key/values (notification template toggles etc.) */
  if (seg === "settings") {
    const entries = Array.isArray(body.entries) ? body.entries : [];
    for (const e of entries as { key?: unknown; value?: unknown }[]) {
      const key = str(e.key, 60);
      if (!key) continue;
      const value = JSON.stringify(e.value ?? null);
      const existing = await one("SELECT key FROM settings WHERE key = ?", [key]);
      if (existing) await run("UPDATE settings SET value = ? WHERE key = ?", [value, key]);
      else await run("INSERT INTO settings (key, value) VALUES (?, ?)", [key, value]);
    }
    return json({ ok: true });
  }

  /* Zones & areas */
  if (seg === "zones") {
    const name = str(body.name, 80);
    if (!name) return bad("Zone name required.");
    if (await one("SELECT id FROM zones WHERE name = ?", [name])) return bad("Zone already exists.", 409);
    await run("INSERT INTO zones (name, same_day) VALUES (?, ?)", [name, body.same_day === false ? 0 : 1]);
    return json({ ok: true });
  }
  if (seg === "areas") {
    const zoneId = num(body.zone_id);
    const name = str(body.name, 80);
    if (!zoneId || !name) return bad("Zone and area name required.");
    await run("INSERT INTO areas (zone_id, name) VALUES (?, ?)", [zoneId, name]);
    return json({ ok: true });
  }

  return bad("Unknown endpoint", 404);
}

/* ---------------------------------- PATCH --------------------------------- */

const QUOTE_STATUSES = ["new", "quoted", "won", "lost", "booked"];
const BOOKING_STATUSES = ["confirmed", "in_progress", "done", "cancelled"];

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const { path } = await ctx.params;
  const [resource, idStr] = path;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) return bad("Bad id");
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("Invalid JSON body");
  }

  /* Quote pipeline transitions: new → quoted → won / lost → booked */
  if (resource === "quotes") {
    const q = await one<{ id: number; status: string; name: string; phone: string; ref: string }>(
      "SELECT id, status, name, phone, ref FROM quotes WHERE id = ?",
      [id],
    );
    if (!q) return bad("Quote not found", 404);
    const updates: string[] = [];
    const args: (string | number | null)[] = [];

    if (body.status !== undefined) {
      const to = String(body.status);
      if (!QUOTE_STATUSES.includes(to)) return bad("Invalid status.");
      if (to === "quoted") {
        const final = num(body.final_kes);
        if (!final) return bad("Setting a quote to 'quoted' needs a final KES amount.");
        updates.push("final_kes = ?", "decided_at = datetime('now')");
        args.push(final);
        const client = await one<{ phone: string; whatsapp_opt_in: number; name: string }>(
          "SELECT phone, whatsapp_opt_in, name FROM clients WHERE id = (SELECT client_id FROM quotes WHERE id = ?)",
          [id],
        );
        if (client && client.whatsapp_opt_in) {
          const validUntil = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
          const bodyText = tQuoteSent(client.name, q.ref, kes(final), validUntil);
          await logNotification({ to_phone: client.phone, template: "quote_sent", related_type: "quote", related_id: id, body: bodyText });
        }
      }
      if (to === "won" || to === "lost") updates.push("decided_at = datetime('now')");
      updates.push("status = ?");
      args.push(to);
      await logStatus("quote", id, q.status, to, str(body.note, 200));
    }
    if (body.final_kes !== undefined && body.status === undefined) {
      const final = num(body.final_kes);
      if (final === null) return bad("final_kes must be a positive number.");
      updates.push("final_kes = ?");
      args.push(final);
    }
    if (!updates.length) return bad("Nothing to update.");
    args.push(id);
    await run(`UPDATE quotes SET ${updates.join(", ")} WHERE id = ?`, args);
    return json({ ok: true });
  }

  /* Booking reschedule / crew reassignment / status — conflict-checked */
  if (resource === "bookings") {
    const b = await one<{ id: number; status: string; date: string; window_start: string; window_end: string; crew_id: number | null; recurring_id: number | null; notes: string }>(
      "SELECT id, status, date, window_start, window_end, crew_id, recurring_id, notes FROM bookings WHERE id = ?",
      [id],
    );
    if (!b) return bad("Booking not found", 404);
    const date = body.date !== undefined ? str(body.date, 10) : b.date;
    const ws = body.window_start !== undefined ? str(body.window_start, 5) : b.window_start;
    const we = body.window_end !== undefined ? str(body.window_end, 5) : b.window_end;
    let crewId = body.crew_id !== undefined ? num(body.crew_id) : b.crew_id;
    if (body.crew_id === null) crewId = null;
    if (!DATE_RE.test(date)) return bad("Invalid date.");
    if (!TIME_RE.test(ws) || !TIME_RE.test(we)) return bad("Invalid window times.");
    if (ws >= we) return bad("Window end must be after start.");
    if (crewId && !(await one("SELECT id FROM crews WHERE id = ? AND active = 1", [crewId]))) return bad("Unknown crew.");

    const status = body.status !== undefined ? String(body.status) : b.status;
    if (!BOOKING_STATUSES.includes(status)) return bad("Invalid booking status.");

    if (crewId && (status === "confirmed" || status === "in_progress")) {
      const conflict = await findCrewConflict(crewId, date, ws, we, id);
      if (conflict) {
        return json(
          {
            ok: false,
            error: `Crew already booked ${conflict.date} ${conflict.window_start}–${conflict.window_end}.`,
            conflict: { date: conflict.date, window_start: conflict.window_start, window_end: conflict.window_end },
          },
          409,
        );
      }
    }

    await run(
      "UPDATE bookings SET date = ?, window_start = ?, window_end = ?, crew_id = ?, status = ?, notes = ?, updated_at = datetime('now') WHERE id = ?",
      [date, ws, we, crewId, status, body.notes !== undefined ? str(body.notes, 500) : b.notes, id],
    );
    if (status !== b.status) {
      await logStatus("booking", id, b.status, status, str(body.note, 200));
      if (status === "done") {
        const info = await one<{ phone: string; opt: number; name: string }>(
          `SELECT c.phone AS phone, c.whatsapp_opt_in AS opt, c.name AS name
           FROM bookings bk JOIN clients c ON c.id = bk.client_id WHERE bk.id = ?`,
          [id],
        );
        if (info && info.opt) {
          const bodyText = `Thank you ${info.name}! Your clean is done — we'd love a quick Google review if you're happy: https://g.page/r/zenfreshcleanerske/review — Zen Fresh Cleaners KE`;
          await logNotification({ to_phone: info.phone, template: "job_done_thanks", related_type: "booking", related_id: id, body: bodyText });
        }
      }
    }
    return json({ ok: true });
  }

  /* Clients */
  if (resource === "clients") {
    const c = await one("SELECT id FROM clients WHERE id = ?", [id]);
    if (!c) return bad("Client not found", 404);
    const updates: string[] = [];
    const args: (string | number | null)[] = [];
    if (body.name !== undefined) {
      const name = str(body.name, 80);
      if (name.length < 2) return bad("Name too short.");
      updates.push("name = ?");
      args.push(name);
    }
    if (body.phone !== undefined) {
      const phone = normalizePhone(str(body.phone, 40));
      if (!phone) return bad("Invalid phone.");
      const dup = await one("SELECT id FROM clients WHERE phone = ? AND id != ?", [phone, id]);
      if (dup) return bad("Another client already uses this phone.", 409);
      updates.push("phone = ?");
      args.push(phone);
    }
    for (const field of ["email", "address", "notes"] as const) {
      if (body[field] !== undefined) {
        updates.push(`${field} = ?`);
        args.push(str(body[field], field === "notes" ? 500 : 300));
      }
    }
    if (body.default_area_id !== undefined) {
      updates.push("default_area_id = ?");
      args.push(num(body.default_area_id));
    }
    if (body.whatsapp_opt_in !== undefined) {
      updates.push("whatsapp_opt_in = ?");
      args.push(body.whatsapp_opt_in ? 1 : 0);
    }
    if (!updates.length) return bad("Nothing to update.");
    args.push(id);
    await run(`UPDATE clients SET ${updates.join(", ")} WHERE id = ?`, args);
    return json({ ok: true });
  }

  /* Recurring jobs */
  if (resource === "recurring") {
    const r = await one("SELECT id FROM recurring_jobs WHERE id = ?", [id]);
    if (!r) return bad("Recurring job not found", 404);
    const updates: string[] = [];
    const args: (string | number | null)[] = [];
    if (body.active !== undefined) {
      updates.push("active = ?");
      args.push(body.active ? 1 : 0);
    }
    if (Array.isArray(body.weekdays)) {
      const weekdays = (body.weekdays as unknown[]).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
      if (!weekdays.length) return bad("weekdays cannot be empty.");
      updates.push("weekdays = ?");
      args.push(JSON.stringify([...new Set(weekdays)].sort()));
    }
    if (body.crew_id !== undefined) {
      updates.push("crew_id = ?");
      args.push(num(body.crew_id));
    }
    if (body.price_kes !== undefined) {
      updates.push("price_kes = ?");
      args.push(num(body.price_kes));
    }
    if (!updates.length) return bad("Nothing to update.");
    args.push(id);
    await run(`UPDATE recurring_jobs SET ${updates.join(", ")} WHERE id = ?`, args);
    return json({ ok: true });
  }

  /* Add-ons */
  if (resource === "addons") {
    const a = await one("SELECT id FROM addons WHERE id = ?", [id]);
    if (!a) return bad("Add-on not found", 404);
    const updates: string[] = [];
    const args: (string | number | null)[] = [];
    if (body.name !== undefined) {
      const name = str(body.name, 80);
      if (name.length < 2) return bad("Name too short.");
      updates.push("name = ?");
      args.push(name);
    }
    if (body.price_low_kes !== undefined || body.price_high_kes !== undefined) {
      const cur = await one<{ l: number; h: number }>("SELECT price_low_kes AS l, price_high_kes AS h FROM addons WHERE id = ?", [id]);
      const low = num(body.price_low_kes) ?? cur?.l ?? 0;
      const high = num(body.price_high_kes) ?? cur?.h ?? low;
      if (high < low) return bad("High price must be ≥ low.");
      updates.push("price_low_kes = ?", "price_high_kes = ?");
      args.push(low, high);
    }
    if (body.active !== undefined) {
      updates.push("active = ?");
      args.push(body.active ? 1 : 0);
    }
    if (!updates.length) return bad("Nothing to update.");
    args.push(id);
    await run(`UPDATE addons SET ${updates.join(", ")} WHERE id = ?`, args);
    return json({ ok: true });
  }

  /* Crews */
  if (resource === "crews") {
    const c = await one("SELECT id FROM crews WHERE id = ?", [id]);
    if (!c) return bad("Crew not found", 404);
    const updates: string[] = [];
    const args: (string | number)[] = [];
    if (body.name !== undefined) {
      const name = str(body.name, 80);
      if (name.length < 2) return bad("Name too short.");
      updates.push("name = ?");
      args.push(name);
    }
    if (body.phone !== undefined) {
      updates.push("phone = ?");
      args.push(str(body.phone, 40));
    }
    if (body.active !== undefined) {
      updates.push("active = ?");
      args.push(body.active ? 1 : 0);
    }
    if (!updates.length) return bad("Nothing to update.");
    args.push(id);
    await run(`UPDATE crews SET ${updates.join(", ")} WHERE id = ?`, args);
    return json({ ok: true });
  }

  /* Services */
  if (resource === "services") {
    const s = await one("SELECT id FROM services WHERE id = ?", [id]);
    if (!s) return bad("Service not found", 404);
    const updates: string[] = [];
    const args: (string | number)[] = [];
    if (body.active !== undefined) {
      updates.push("active = ?");
      args.push(body.active ? 1 : 0);
    }
    if (body.name !== undefined) {
      const name = str(body.name, 80);
      if (name.length < 2) return bad("Name too short.");
      updates.push("name = ?");
      args.push(name);
    }
    if (!updates.length) return bad("Nothing to update.");
    args.push(id);
    await run(`UPDATE services SET ${updates.join(", ")} WHERE id = ?`, args);
    return json({ ok: true });
  }

  return bad("Unknown endpoint", 404);
}

/* ----------------------------------- GET ---------------------------------- */

export async function GET(_req: NextRequest, ctx: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const { path } = await ctx.params;
  const [resource] = path;

  if (resource === "payments" && path[1] === "state" && path[2]) {
    const id = Number(path[2]);
    if (!Number.isInteger(id)) return bad("Bad id");
    const state = await bookingPaymentState(id);
    return json({ ok: true, ...state });
  }
  if (resource === "recurring" && path[1] === "generate") {
    const created = await ensureUpcomingRecurring();
    return json({ ok: true, bookings_generated: created });
  }
  return bad("Unknown endpoint", 404);
}
