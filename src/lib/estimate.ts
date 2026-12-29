import { all } from "./db";

export const SIZE_BANDS = ["1–2", "3–4", "5+"] as const;
export type SizeBand = (typeof SIZE_BANDS)[number];

type RateRow = { service_id: number; size_band: string; low_kes: number; high_kes: number };
type AddonRow = {
  id: number;
  service_id: number | null;
  name: string;
  price_low_kes: number;
  price_high_kes: number;
  active: number;
};

export type Estimate = { low: number; high: number; lines: { label: string; low: number; high: number }[] };

/** Compute a KES low–high estimate from the live rate card (parameterized queries only). */
export async function computeEstimate(
  serviceId: number,
  sizeBand: string,
  addonIds: number[],
): Promise<Estimate | null> {
  const base = (await all<RateRow>(
    "SELECT service_id, size_band, low_kes, high_kes FROM rate_items WHERE service_id = ? AND size_band = ?",
    [serviceId, sizeBand],
  ))[0];
  if (!base) return null;

  const lines: Estimate["lines"] = [
    { label: `${sizeBand} base rate`, low: base.low_kes, high: base.high_kes },
  ];

  if (addonIds.length) {
    const placeholders = addonIds.map(() => "?").join(",");
    const rows = await all<AddonRow>(
      `SELECT id, service_id, name, price_low_kes, price_high_kes, active FROM addons WHERE id IN (${placeholders}) AND active = 1`,
      addonIds,
    );
    for (const a of rows) {
      lines.push({ label: a.name, low: a.price_low_kes, high: a.price_high_kes });
    }
  }

  const low = lines.reduce((s, l) => s + l.low, 0);
  const high = lines.reduce((s, l) => s + l.high, 0);
  return { low, high, lines };
}

export function isSizeBand(v: string): v is SizeBand {
  return (SIZE_BANDS as readonly string[]).includes(v);
}
