import { NextRequest, NextResponse } from "next/server";
import { one, run } from "@/lib/db";
import { hashPassword } from "@/lib/pw";
import { PORTAL_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import { findOrCreateClient } from "@/lib/ops";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phoneRaw = String(body.phone ?? "").trim();
  const password = String(body.password ?? "");

  if (name.length < 2) return NextResponse.json({ ok: false, error: "Please enter your name." }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ ok: false, error: "Please enter a valid email." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ ok: false, error: "Password needs at least 8 characters." }, { status: 400 });

  const client = await findOrCreateClient(name, phoneRaw);
  const existing = await one("SELECT id FROM portal_users WHERE email = ?", [email]);
  if (existing) return NextResponse.json({ ok: false, error: "That email already has an account — sign in instead." }, { status: 409 });

  await run("INSERT INTO portal_users (email, password_hash, client_id) VALUES (?, ?, ?)", [email, hashPassword(password), client.id]);
  const user = await one<{ id: number }>("SELECT id FROM portal_users WHERE email = ?", [email]);

  const res = NextResponse.json({ ok: true, client_id: client.id, name: client.name });
  res.cookies.set({
    ...sessionCookieOptions("portal"),
    name: PORTAL_COOKIE,
    value: signSession("portal", user!.id),
  });
  return res;
}
