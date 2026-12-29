import { NextRequest, NextResponse } from "next/server";
import { all } from "@/lib/db";
import { computeEstimate } from "@/lib/estimate";

export const dynamic = "force-dynamic";

/** GET /api/estimate?service=<id>&size=1–2&addons=1,2 — public instant estimate. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const serviceId = Number(sp.get("service"));
  const size = sp.get("size") || "";
  const addons = (sp.get("addons") || "")
    .split(",")
    .map((x) => Number(x.trim()))
    .filter((x) => Number.isInteger(x) && x > 0)
    .slice(0, 8);

  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return NextResponse.json({ ok: false, error: "service required" }, { status: 400 });
  }
  const svc = (await all("SELECT id FROM services WHERE id = ? AND active = 1", [serviceId]))[0];
  if (!svc) {
    return NextResponse.json({ ok: false, error: "unknown service" }, { status: 400 });
  }
  const est = await computeEstimate(serviceId, size, addons);
  if (!est) {
    return NextResponse.json({ ok: false, error: "no rate for this service/size" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, low: est.low, high: est.high, lines: est.lines });
}
