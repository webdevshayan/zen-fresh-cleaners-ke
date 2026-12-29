import { NextRequest, NextResponse } from "next/server";
import { one, run } from "@/lib/db";
import { getPortalUserId } from "@/lib/session";
import { createBooking, logStatus, sendBookingConfirmation } from "@/lib/ops";
import { logNotification } from "@/lib/notify";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Customer portal actions — every query is scoped to the signed-in client,
 * so one customer can never read or touch another's data (no IDOR).
 */
export async function POST(req: NextRequest) {
  const userId = await getPortalUserId();
  if (!userId) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  const client = await one<{ id: number; name: string; phone: string; address: string }>(
    "SELECT c.* FROM portal_users u JOIN clients c ON c.id = u.client_id WHERE u.id = ?",
    [userId],
  );
  if (!client) return NextResponse.json({ ok: false, error: "Account error — sign in again." }, { status: 401 });

  const action = String(body.action ?? "");

  /* "Approve & book" from the quote screen */
  if (action === "book") {
    const quoteId = Number(body.quote_id);
    const date = String(body.date ?? "");
    const ws = String(body.window_start ?? "");
    const we = String(body.window_end ?? "");
    if (!Number.isInteger(quoteId) || !DATE_RE.test(date) || !TIME_RE.test(ws) || !TIME_RE.test(we)) {
      return NextResponse.json({ ok: false, error: "Choose your preferred date and arrival window." }, { status: 400 });
    }
    if (ws >= we) return NextResponse.json({ ok: false, error: "Window end must be after start." }, { status: 400 });
    const quote = await one<{ id: number; client_id: number; status: string; service_id: number; ref: string }>(
      "SELECT id, client_id, status, service_id, ref FROM quotes WHERE id = ?",
      [quoteId],
    );
    if (!quote || quote.client_id !== client.id) {
      return NextResponse.json({ ok: false, error: "Quote not found for your account." }, { status: 404 });
    }
    if (!["quoted", "won"].includes(quote.status)) {
      return NextResponse.json({ ok: false, error: "This quote isn't open for booking yet." }, { status: 409 });
    }
    const booking = await createBooking({
      quote_id: quote.id,
      client_id: client.id,
      service_id: quote.service_id,
      address: String(body.address ?? "").trim() || client.address || "(confirm address with us)",
      date,
      window_start: ws,
      window_end: we,
      crew_id: null,
      price_kes: null,
      status: "confirmed",
      notes: `Booked from customer portal (quote ${quote.ref}) — crew to be assigned.`,
    });
    await run("UPDATE quotes SET status = 'won', decided_at = datetime('now') WHERE id = ?", [quote.id]);
    await logStatus("quote", quote.id, quote.status, "won", "Approved in portal");
    await sendBookingConfirmation(booking.id);
    return NextResponse.json({ ok: true, booking_id: booking.id });
  }

  /* Reschedule request — flips an alert into the admin inbox */
  if (action === "reschedule") {
    const bookingId = Number(body.booking_id);
    const note = String(body.note ?? "").slice(0, 300);
    if (!Number.isInteger(bookingId)) return NextResponse.json({ ok: false, error: "Booking required." }, { status: 400 });
    const booking = await one<{ id: number; client_id: number; notes: string }>("SELECT id, client_id, notes FROM bookings WHERE id = ?", [bookingId]);
    if (!booking || booking.client_id !== client.id) {
      return NextResponse.json({ ok: false, error: "Booking not found for your account." }, { status: 404 });
    }
    const msg = `Reschedule request from ${client.name} for booking #${bookingId}: ${note || "no details given"}`;
    await logNotification({
      to_phone: "+254119222333",
      template: "reschedule_request",
      related_type: "booking",
      related_id: bookingId,
      body: msg,
    });
    await run(
      "UPDATE bookings SET notes = ?, updated_at = datetime('now') WHERE id = ?",
      [`${booking.notes} [reschedule requested: ${note}]`.trim(), bookingId],
    );
    await logStatus("booking", bookingId, null, "reschedule_requested", note);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 404 });
}
