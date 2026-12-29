import { NextRequest, NextResponse } from "next/server";
import { one } from "@/lib/db";
import { verifyPassword } from "@/lib/pw";
import { ADMIN_COOKIE, sessionCookieOptions } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");
  if (!username || !password) {
    return NextResponse.json({ ok: false, error: "Username and password required" }, { status: 400 });
  }
  const admin = await one<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM admin_users WHERE username = ? AND active = 1",
    [username],
  );
  if (!admin || !verifyPassword(password, admin.password_hash)) {
    return NextResponse.json({ ok: false, error: "Wrong username or password" }, { status: 401 });
  }
  const { signSession } = await import("@/lib/session");
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    ...sessionCookieOptions("admin"),
    name: ADMIN_COOKIE,
    value: signSession("admin", admin.id),
  });
  return res;
}
