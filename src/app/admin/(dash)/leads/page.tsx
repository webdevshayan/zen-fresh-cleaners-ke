import { all } from "@/lib/db";
import { weekStart, todayISO } from "@/lib/format";
import LeadBoard, { type LeadRow } from "@/components/admin/LeadBoard";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const quotes = (await all<LeadRow>(
    `SELECT q.id, q.ref, q.name, q.phone, q.service_id, q.size_band, q.addons, q.est_low_kes, q.est_high_kes,
            q.final_kes, q.location_text, q.message, q.source, q.status, q.created_at, q.decided_at,
            q.client_id, s.name AS service_name, c.name AS client_name, c.address AS client_address,
            c.default_area_id AS client_area_id
     FROM quotes q
     JOIN services s ON s.id = q.service_id
     LEFT JOIN clients c ON c.id = q.client_id
     ORDER BY CASE q.status WHEN 'new' THEN 0 WHEN 'quoted' THEN 1 WHEN 'won' THEN 2 ELSE 3 END, q.created_at DESC
     LIMIT 200`,
  )) as LeadRow[];

  const services = await all<{ id: number; name: string }>("SELECT id, name FROM services WHERE active = 1 ORDER BY sort");
  const crews = await all<{ id: number; name: string }>("SELECT id, name FROM crews WHERE active = 1 ORDER BY name");
  const areas = await all<{ id: number; name: string; zone_id: number }>("SELECT id, name, zone_id FROM areas ORDER BY name");
  const zones = await all<{ id: number; name: string }>("SELECT id, name FROM zones ORDER BY id");

  // Weekly counts header
  const ws = weekStart(todayISO());
  const counts = (await all<{ status: string; n: number }>(
    "SELECT status, COUNT(*) AS n FROM quotes WHERE created_at >= ? GROUP BY status",
    [`${ws} 00:00:00`],
  )) as { status: string; n: number }[];
  const countMap = Object.fromEntries(counts.map((c) => [c.status, c.n]));

  return (
    <LeadBoard
      quotes={quotes}
      services={services}
      crews={crews}
      areas={areas}
      zones={zones}
      weekly={{ new: countMap["new"] ?? 0, quoted: countMap["quoted"] ?? 0, won: countMap["won"] ?? 0 }}
    />
  );
}
