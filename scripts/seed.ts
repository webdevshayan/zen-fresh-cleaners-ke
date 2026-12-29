/**
 * Seed demo data: zones/areas, services, rate card, add-ons, crews,
 * a few clients + quotes/bookings, and the admin user.
 * Run: npm run seed   (DATABASE_URL defaults to file:local.db)
 */
import { createClient } from "@libsql/client";
import { SCHEMA_SQL } from "../src/lib/schema.ts";
import { hashPassword } from "../src/lib/pw.ts";

const url = process.env.DATABASE_URL || "file:local.db";
const db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });

const addDays = (iso: string, d: number) => {
  const x = new Date(`${iso}T12:00:00`);
  x.setDate(x.getDate() + d);
  return x.toISOString().slice(0, 10);
};
const today = new Date().toISOString().slice(0, 10);

await db.executeMultiple(SCHEMA_SQL);
console.log("Schema ready at", url);

async function exists(table: string): Promise<boolean> {
  const r = await db.execute({ sql: `SELECT COUNT(*) AS n FROM ${table}`, args: [] });
  return Number(r.rows[0].n) > 0;
}

/* Admin user */
const adminUser = process.env.ADMIN_USERNAME || "admin";
const adminPass = process.env.ADMIN_PASSWORD || "admin-demo-2024";
const adminExists = await db.execute({ sql: "SELECT id FROM admin_users WHERE username = ?", args: [adminUser] });
if (adminExists.rows.length === 0) {
  await db.execute({
    sql: "INSERT INTO admin_users (username, name, password_hash) VALUES (?, ?, ?)",
    args: [adminUser, process.env.ADMIN_NAME || "Wanjiru (Owner)", hashPassword(adminPass)],
  });
  console.log(`Admin seeded — username: ${adminUser} password: ${adminPass} (change in production!)`);
} else {
  console.log("Admin user already present.");
}

if (await exists("services")) {
  console.log("Services already seeded — skipping demo data.");
  process.exit(0);
}

/* Zones & areas */
const zones: [string, number][] = [
  ["Westlands & Kilimani", 1],
  ["Runda & Gigiri", 0],
  ["Karen & Lang'ata", 0],
  ["CBD & South B/C", 1],
  ["Kiambu Rd & Ruaka", 0],
];
const zoneIds: Record<string, number> = {};
for (const [name, sameDay] of zones) {
  await db.execute({ sql: "INSERT INTO zones (name, same_day) VALUES (?, ?)", args: [name, sameDay] });
  const r = await db.execute({ sql: "SELECT id FROM zones WHERE name = ?", args: [name] });
  zoneIds[name] = Number(r.rows[0].id);
}
const areas: [string, string][] = [
  ["Westlands", "Westlands & Kilimani"],
  ["Kilimani", "Westlands & Kilimani"],
  ["Kileleshwa", "Westlands & Kilimani"],
  ["Lavington", "Westlands & Kilimani"],
  ["Runda", "Runda & Gigiri"],
  ["Gigiri", "Runda & Gigiri"],
  ["Parklands", "Runda & Gigiri"],
  ["Karen", "Karen & Lang'ata"],
  ["Lang'ata", "Karen & Lang'ata"],
  ["Nairobi CBD", "CBD & South B/C"],
  ["South B", "CBD & South B/C"],
  ["South C", "CBD & South B/C"],
  ["Upper Hill", "CBD & South B/C"],
  ["Kiambu Road", "Kiambu Rd & Ruaka"],
  ["Ruaka", "Kiambu Rd & Ruaka"],
  ["Ridgeways", "Kiambu Rd & Ruaka"],
];
const areaIds: Record<string, number> = {};
for (const [name, zone] of areas) {
  await db.execute({ sql: "INSERT INTO areas (zone_id, name) VALUES (?, ?)", args: [zoneIds[zone], name] });
  const r = await db.execute({ sql: "SELECT id FROM areas WHERE name = ?", args: [name] });
  areaIds[name] = Number(r.rows[0].id);
}

/* Services */
const services: [string, string, string, number][] = [
  ["deep-cleaning", "Deep Cleaning", "rooms", 1],
  ["sofa-cleaning", "Sofa Cleaning", "seats", 2],
  ["carpet-cleaning", "Carpet Cleaning", "seats", 3],
  ["mattress-cleaning", "Mattress Cleaning", "seats", 4],
  ["curtain-cleaning", "Curtain Cleaning", "seats", 5],
  ["move-in-move-out-cleaning", "Move-In / Move-Out Cleaning", "rooms", 6],
  ["office-commercial-cleaning", "Office / Commercial Cleaning", "rooms", 7],
];
const svcIds: Record<string, number> = {};
for (const [slug, name, unit, sort] of services) {
  await db.execute({ sql: "INSERT INTO services (slug, name, unit_type, sort) VALUES (?, ?, ?, ?)", args: [slug, name, unit, sort] });
  const r = await db.execute({ sql: "SELECT id FROM services WHERE slug = ?", args: [slug] });
  svcIds[slug] = Number(r.rows[0].id);
}

/* Rate card (demo prices — owner edits in Settings) */
const rates: [string, string, number, number][] = [
  ["deep-cleaning", "1–2", 6500, 9000],
  ["deep-cleaning", "3–4", 11000, 16000],
  ["deep-cleaning", "5+", 17000, 26000],
  ["sofa-cleaning", "1–2", 2500, 4000],
  ["sofa-cleaning", "3–4", 4500, 7000],
  ["sofa-cleaning", "5+", 7500, 11000],
  ["carpet-cleaning", "1–2", 2000, 3500],
  ["carpet-cleaning", "3–4", 4000, 6500],
  ["carpet-cleaning", "5+", 7000, 10000],
  ["mattress-cleaning", "1–2", 1800, 3000],
  ["mattress-cleaning", "3–4", 3200, 5000],
  ["mattress-cleaning", "5+", 5500, 8000],
  ["curtain-cleaning", "1–2", 2000, 3500],
  ["curtain-cleaning", "3–4", 3500, 5500],
  ["curtain-cleaning", "5+", 6000, 9000],
  ["move-in-move-out-cleaning", "1–2", 9000, 13000],
  ["move-in-move-out-cleaning", "3–4", 14000, 20000],
  ["move-in-move-out-cleaning", "5+", 22000, 32000],
  ["office-commercial-cleaning", "1–2", 8000, 12000],
  ["office-commercial-cleaning", "3–4", 13000, 19000],
  ["office-commercial-cleaning", "5+", 20000, 30000],
];
for (const [slug, band, low, high] of rates) {
  await db.execute({
    sql: "INSERT INTO rate_items (service_id, size_band, low_kes, high_kes) VALUES (?, ?, ?, ?)",
    args: [svcIds[slug], band, low, high],
  });
}

/* Add-ons (global + service-specific) */
const addons: (string | number | null)[][] = [
  [null, "Sofa Extraction", 2000, 3500],
  [null, "Carpet / Rugs", 1500, 2500],
  [null, "Mattress Care", 1200, 2000],
  [null, "Curtains", 1500, 2500],
  [svcIds["office-commercial-cleaning"], "After-hours surcharge", 1000, 1500],
];
for (const [sid, name, low, high] of addons) {
  await db.execute({
    sql: "INSERT INTO addons (service_id, name, price_low_kes, price_high_kes) VALUES (?, ?, ?, ?)",
    args: [sid, String(name), Number(low), Number(high)],
  });
}

/* Crews */
const crews: [string, string, string[]][] = [
  ["Crew A — Grace", "+254700111001", ["Grace N.", "Peter K."]],
  ["Crew B — Mary", "+254700111002", ["Mary W.", "Sam O.", "Alice M."]],
  ["Crew C — Joseph", "+254700111003", ["Joseph L.", "Brian T."]],
];
const crewIds: number[] = [];
for (const [name, phone, members] of crews) {
  await db.execute({ sql: "INSERT INTO crews (name, phone, members) VALUES (?, ?, ?)", args: [name, phone, JSON.stringify(members)] });
  const r = await db.execute({ sql: "SELECT id FROM crews WHERE name = ?", args: [name] });
  crewIds.push(Number(r.rows[0].id));
}

/* Demo clients (includes an Airbnb host for recurring demo) */
const clients: [string, string, string, string | null, string][] = [
  ["Amina Wanjiku", "+254712345001", "Kileleshwa", "Kileleshwa", "Gate code 4321. Prefers morning windows."],
  ["Keja Stays (Airbnb host)", "+254712345002", "Westlands", "Westlands", "6 apartments. Turnovers need same-day handover grade."],
  ["Brightpath Consulting", "+254712345003", "Upper Hill", "Upper Hill", "Office floor 3. Weekend deep clean monthly."],
];
const clientIds: number[] = [];
for (const [name, phone, address, area, notes] of clients) {
  await db.execute({
    sql: "INSERT INTO clients (name, phone, address, default_area_id, notes) VALUES (?, ?, ?, ?, ?)",
    args: [name, phone, address, area ? areaIds[area] : null, notes],
  });
  const r = await db.execute({ sql: "SELECT id FROM clients WHERE phone = ?", args: [phone] });
  clientIds.push(Number(r.rows[0].id));
}

/* Demo quotes across the pipeline */
const quotes: (string | number | null)[][] = [
  ["ZFC-2418", clientIds[0], "Amina Wanjiku", "+254712345001", svcIds["deep-cleaning"], "3–4", '["Sofa Extraction"]', 13000, 19500, 15000, "Kileleshwa", "form", "new"],
  ["ZFC-2451", null, "Dennis Mutua", "+254722333444", svcIds["sofa-cleaning"], "1–2", "[]", 2500, 4000, null, "Kilimani", "form", "quoted"],
  ["ZFC-2502", clientIds[2], "Brightpath Consulting", "+254712345003", svcIds["office-commercial-cleaning"], "3–4", "[]", 13000, 19000, 16000, "Upper Hill", "whatsapp", "won"],
];
for (const [ref, cid, name, phone, sid, band, addonsJson, low, high, final, loc, source, status] of quotes) {
  await db.execute({
    sql: `INSERT INTO quotes (ref, client_id, name, phone, service_id, size_band, addons, est_low_kes, est_high_kes, final_kes, location_text, message, source, status, consent)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Demo seed row', ?, ?, 1)`,
    args: [ref, cid, name, phone, sid, band, addonsJson, low, high, final, loc, source, status],
  });
}

/* Demo bookings: one today, one later this week, one done last week */
const bookings: (string | string[] | number | null)[][] = [
  [clientIds[1], svcIds["deep-cleaning"], "Penthouse 4B, Delta Towers, Westlands", areaIds["Westlands"], addDays(today, 0), "11:00", "14:00", crewIds[0], "confirmed", 12000, "Airbnb handover — leave keys with caretaker."],
  [clientIds[0], svcIds["deep-cleaning"], "House 12, Riverside Gardens, Kileleshwa", areaIds["Kileleshwa"], addDays(today, 2), "09:00", "12:00", crewIds[1], "confirmed", 15000, "Bring descaler for hard water."],
  [clientIds[2], svcIds["office-commercial-cleaning"], "Floor 3, Brightpath Plaza, Upper Hill", areaIds["Upper Hill"], addDays(today, -7), "08:00", "13:00", crewIds[2], "done", 16000, "Monthly office deep clean."],
];
let doneBookingId = 0;
for (const [cid, sid, address, aid, date, ws, we, crew, status, price, notes] of bookings) {
  await db.execute({
    sql: `INSERT INTO bookings (client_id, service_id, address, area_id, date, window_start, window_end, crew_id, status, price_kes, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [cid, sid, address, aid, date, ws, we, crew, status, price, notes],
  });
  const r = await db.execute({
    sql: "SELECT id FROM bookings WHERE client_id = ? AND date = ? ORDER BY id DESC LIMIT 1",
    args: [cid, date],
  });
  const id = Number(r.rows[0].id);
  if (status === "done") doneBookingId = id;
}

/* A payment against the completed job */
if (doneBookingId) {
  await db.execute({
    sql: "INSERT INTO payments (booking_id, client_id, amount_kes, kind, method, mpesa_ref, status, receipt_sent) VALUES (?, ?, ?, 'full', 'mpesa_send', 'SBX2DEMO9Q', 'paid', 1)",
    args: [doneBookingId, clientIds[2], 16000],
  });
}

/* Recurring Airbnb turnover — Tue & Fri mornings */
await db.execute({
  sql: `INSERT INTO recurring_jobs (client_id, service_id, address, area_id, cadence, weekdays, window_start, window_end, price_kes, next_date, crew_id)
        VALUES (?, ?, ?, ?, 'weekly', '[2,5]', '11:00', '13:00', 12000, ?, ?)`,
  args: [clientIds[1], svcIds["deep-cleaning"], "Penthouse 4B, Delta Towers, Westlands", areaIds["Westlands"], addDays(today, 1), crewIds[0]],
});

/* Notification templates toggles */
await db.execute({ sql: "INSERT INTO settings (key, value) VALUES ('templates', ?)", args: [JSON.stringify({ quote_ack: true, quote_sent: true, booking_confirmed: true, day_before_reminder: true, payment_receipt: true, job_done_thanks: true })] });

console.log("Seed complete: 5 zones, 16 areas, 7 services, 21 rate rows, 5 add-ons, 3 crews, 3 clients, 3 quotes, 3 bookings, 1 payment, 1 recurring job.");
