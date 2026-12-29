import { NextRequest, NextResponse } from "next/server";
import { all, one, run } from "@/lib/db";
import { computeEstimate } from "@/lib/estimate";
import { findOrCreateClient } from "@/lib/ops";
import { normalizePhone, waLink } from "@/lib/phone";
import { logNotification, tQuoteAck } from "@/lib/notify";

export const dynamic = "force-dynamic";

const SOURCES = new Set(["form", "whatsapp", "phone", "instagram", "walk_in"]);

async function generateRef(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const ref = `ZFC-${Math.floor(1000 + Math.random() * 9000)}`;
    const exists = await one("SELECT id FROM quotes WHERE ref = ?", [ref]);
    if (!exists) return ref;
  }
  return `ZFC-${Date.now() % 10000}`;
}

/**
 * POST /api/quote — public quote capture (M1).
 * Everything is persisted server-side; the success response only returns after the
 * row is committed. Phone is normalized to +254…; optional estimate parameters from
 * the calculator travel with the request.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const phoneInput = String(body.phone ?? "").trim();
  const serviceId = Number(body.service_id);
  const location = String(body.location ?? "").trim().slice(0, 160);
  const message = String(body.message ?? "").trim().slice(0, 1000);
  const source = SOURCES.has(String(body.source)) ? String(body.source) : "form";
  const consent = body.consent === true || body.consent === "on" || body.consent === 1;

  const phone = normalizePhone(phoneInput);
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ ok: false, error: "Please give us a name (2–80 characters)." }, { status: 400 });
  }
  if (!phone) {
    return NextResponse.json(
      { ok: false, error: "Please use a valid Kenyan number, e.g. 0712 345 678 or 0119 222 333." },
      { status: 400 },
    );
  }
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return NextResponse.json({ ok: false, error: "Please choose a service." }, { status: 400 });
  }
  const svc = await one<{ id: number; name: string }>("SELECT id, name FROM services WHERE id = ? AND active = 1", [serviceId]);
  if (!svc) {
    return NextResponse.json({ ok: false, error: "Unknown service." }, { status: 400 });
  }
  if (!consent) {
    return NextResponse.json({ ok: false, error: "We need your consent to contact you about this quote." }, { status: 400 });
  }
  if (!location) {
    return NextResponse.json({ ok: false, error: "Tell us where you are (estate/area)." }, { status: 400 });
  }

  // Optional estimate from the calculator
  let estLow: number | null = null;
  let estHigh: number | null = null;
  let sizeBand = "";
  let addonNames: string[] = [];
  const addonIds = Array.isArray(body.addon_ids)
    ? (body.addon_ids as unknown[]).map((x) => Number(x)).filter((x) => Number.isInteger(x) && x > 0).slice(0, 8)
    : [];
  if (typeof body.size_band === "string" && ["1–2", "3–4", "5+"].includes(body.size_band)) {
    sizeBand = body.size_band;
    const est = await computeEstimate(serviceId, sizeBand, addonIds);
    if (est) {
      // Recompute server-side from the live rate card — client-sent totals are never trusted.
      estLow = est.low;
      estHigh = est.high;
    }
  }
  if (addonIds.length) {
    const rows = await all<{ name: string }>(
      `SELECT name FROM addons WHERE id IN (${addonIds.map(() => "?").join(",")}) AND active = 1`,
      addonIds,
    );
    addonNames = rows.map((r) => r.name);
  }

  // Recognize returning customers by phone (M6) — creates the client record on first contact.
  let clientId: number | null = null;
  try {
    const client = await findOrCreateClient(name, phone, "", null);
    clientId = client.id;
  } catch {
    clientId = null;
  }

  // Match the typed location to a known area when possible.
  const areaRow = await one<{ id: number }>(
    "SELECT id FROM areas WHERE LOWER(name) = LOWER(?) LIMIT 1",
    [location],
  );

  const ref = await generateRef();
  await run(
    `INSERT INTO quotes (ref, client_id, name, phone, service_id, size_band, addons, est_low_kes, est_high_kes, area_id, location_text, message, source, status, consent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    [
      ref,
      clientId,
      name,
      phone,
      serviceId,
      sizeBand,
      JSON.stringify(addonNames),
      estLow,
      estHigh,
      areaRow?.id ?? null,
      location,
      message,
      source,
      consent ? 1 : 0,
    ],
  );
  const q = await one<{ id: number }>("SELECT id FROM quotes WHERE ref = ?", [ref]);

  // Acknowledgement notification (WhatsApp deep-link affordance — no external provider).
  const ackBody = tQuoteAck(name, ref);
  await logNotification({
    to_phone: phone,
    template: "quote_ack",
    related_type: "quote",
    related_id: q?.id ?? null,
    body: ackBody,
  });

  return NextResponse.json({
    ok: true,
    ref,
    ack_link: waLink(phone, ackBody),
    wa_link: waLink(phone, `Hi, my quote request ${ref}: ${svc.name} in ${location}. ${message}`.trim()),
  });
}
