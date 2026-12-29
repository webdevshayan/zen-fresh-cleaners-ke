import { all } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";
import ClientBoard, { type ClientProfileRow } from "@/components/admin/ClientBoard";

export const dynamic = "force-dynamic";

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; c?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const selectedId = Number(sp.c) || null;

  const clients = q
    ? ((await all(
        `SELECT c.*, (SELECT COUNT(*) FROM bookings b WHERE b.client_id = c.id) AS booking_count,
                (SELECT COUNT(*) FROM recurring_jobs r WHERE r.client_id = c.id AND r.active = 1) AS recurring_count
         FROM clients c WHERE c.name LIKE ? OR c.phone LIKE ? OR c.address LIKE ? ORDER BY c.name LIMIT 100`,
        [`%${q}%`, `%${q}%`, `%${q}%`],
      )) as ClientProfileRow[])
    : ((await all(
        `SELECT c.*, (SELECT COUNT(*) FROM bookings b WHERE b.client_id = c.id) AS booking_count,
                (SELECT COUNT(*) FROM recurring_jobs r WHERE r.client_id = c.id AND r.active = 1) AS recurring_count
         FROM clients c ORDER BY c.name LIMIT 100`,
      )) as ClientProfileRow[]);

  const services = await all<{ id: number; name: string }>("SELECT id, name FROM services WHERE active = 1 ORDER BY sort");
  const crews = await all<{ id: number; name: string }>("SELECT id, name FROM crews WHERE active = 1 ORDER BY name");
  const areas = await all<{ id: number; name: string; zone_id: number }>("SELECT id, name, zone_id FROM areas ORDER BY name");

  let profile: Awaited<ReturnType<typeof loadProfile>> = null;
  if (selectedId) profile = await loadProfile(selectedId);

  return <ClientBoard q={q} clients={clients} services={services} crews={crews} areas={areas} profile={profile} />;
}

async function loadProfile(id: number) {
  const client = (
    await all(`SELECT c.*, a.name AS default_area_name FROM clients c LEFT JOIN areas a ON a.id = c.default_area_id WHERE c.id = ?`, [id])
  )[0] as (ClientProfileRow & { default_area_name: string | null }) | undefined;
  if (!client) return null;
  const bookings = (await all(
    `SELECT b.id, b.date, b.window_start, b.window_end, b.status, b.price_kes, b.address, b.notes, s.name AS service_name, cr.name AS crew_name
     FROM bookings b JOIN services s ON s.id = b.service_id LEFT JOIN crews cr ON cr.id = b.crew_id
     WHERE b.client_id = ? ORDER BY b.date DESC LIMIT 30`,
    [id],
  )) as {
    id: number; date: string; window_start: string; window_end: string; status: string;
    price_kes: number | null; address: string; notes: string; service_name: string; crew_name: string | null;
  }[];
  const payments = (await all(
    "SELECT p.id, p.booking_id, p.amount_kes, p.kind, p.method, p.mpesa_ref, p.paid_at FROM payments p WHERE p.client_id = ? ORDER BY p.id DESC LIMIT 20",
    [id],
  )) as { id: number; booking_id: number; amount_kes: number; kind: string; method: string; mpesa_ref: string; paid_at: string }[];
  const recurring = (await all(
    `SELECT r.*, s.name AS service_name, cr.name AS crew_name, a.name AS area_name
     FROM recurring_jobs r JOIN services s ON s.id = r.service_id
     LEFT JOIN crews cr ON cr.id = r.crew_id LEFT JOIN areas a ON a.id = r.area_id
     WHERE r.client_id = ? ORDER BY r.id DESC`,
    [id],
  )) as {
    id: number; service_id: number; address: string; area_id: number | null; cadence: string; weekdays: string;
    window_start: string; window_end: string; price_kes: number | null; next_date: string | null;
    crew_id: number | null; active: number; service_name: string; crew_name: string | null; area_name: string | null;
  }[];
  const portal = await all("SELECT email FROM portal_users WHERE client_id = ?", [id]);
  return { client, bookings, payments, recurring, portalEmails: portal.map((p) => (p as { email: string }).email) };
}
