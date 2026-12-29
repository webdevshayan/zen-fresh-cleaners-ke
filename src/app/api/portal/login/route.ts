import { NextRequest, NextResponse } from "next/server";
import { one } from "@/lib/db";
import { verifyPassword } from "@/lib/pw";
import { PORTAL_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email || !password) {
    return NextResponse.json({ ok: false, error: "Email and password required" }, { status: 400 });
  }
  const user = await one<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM portal_users WHERE email = ?",
    [email],
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json({ ok: false, error: "Wrong email or password" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    ...sessionCookieOptions("portal"),
    name: PORTAL_COOKIE,
    value: signSession("portal", user.id),
  });
  return res;
}
