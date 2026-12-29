import { all, one } from "@/lib/db";
import SettingsBoard, { type RateRow } from "@/components/admin/SettingsBoard";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const services = await all<{ id: number; name: string; slug: string; unit_type: string; active: number }>(
    "SELECT id, name, slug, unit_type, active FROM services ORDER BY sort, id",
  );
  const rates = (await all<RateRow>(
    "SELECT id, service_id, size_band, low_kes, high_kes FROM rate_items ORDER BY service_id, size_band",
  )) as RateRow[];
  const addons = await all<{ id: number; service_id: number | null; name: string; price_low_kes: number; price_high_kes: number; active: number }>(
    "SELECT id, service_id, name, price_low_kes, price_high_kes, active FROM addons ORDER BY service_id, id",
  );
  const crews = await all<{ id: number; name: string; phone: string; members: string; active: number }>(
    "SELECT id, name, phone, members, active FROM crews ORDER BY name",
  );
  const zones = await all<{ id: number; name: string; same_day: number }>("SELECT id, name, same_day FROM zones ORDER BY id");
  const areas = await all<{ id: number; zone_id: number; name: string }>("SELECT id, zone_id, name FROM areas ORDER BY name");
  const tplRow = await one<{ value: string }>("SELECT value FROM settings WHERE key = 'templates'");
  let templates: Record<string, boolean> = {
    quote_ack: true, quote_sent: true, booking_confirmed: true, day_before_reminder: true, payment_receipt: true, job_done_thanks: true,
  };
  try {
    templates = { ...templates, ...JSON.parse(tplRow?.value ?? "{}") };
  } catch {}

  return <SettingsBoard services={services} rates={rates} addons={addons} crews={crews} zones={zones} areas={areas} templates={templates} />;
}
