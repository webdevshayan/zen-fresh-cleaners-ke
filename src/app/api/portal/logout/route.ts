import { NextResponse } from "next/server";
import { clearCookieOptions, PORTAL_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ ...clearCookieOptions("portal"), name: PORTAL_COOKIE, value: "" });
  return res;
}
