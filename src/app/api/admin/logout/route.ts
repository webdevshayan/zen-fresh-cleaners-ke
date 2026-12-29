import { NextResponse } from "next/server";
import { clearCookieOptions, ADMIN_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ ...clearCookieOptions("admin"), name: ADMIN_COOKIE, value: "" });
  return res;
}
