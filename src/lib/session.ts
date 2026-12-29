import { cookies } from "next/headers";
import { hmac } from "./pw";

const SESSION_SECRET = process.env.SESSION_SECRET || "zfc-dev-secret-change-me";
export const ADMIN_COOKIE = "zfc_admin";
export const PORTAL_COOKIE = "zfc_portal";
const SESSION_DAYS = 14;

export function signSession(kind: "admin" | "portal", userId: number): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  const payload = `${kind}.v1.${userId}.${exp}`;
  return `${payload}.${hmac(SESSION_SECRET, payload)}`;
}

export function verifySession(kind: "admin" | "portal", token: string | undefined): number | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [k, v, userId, exp, sig] = parts;
  if (k !== kind || v !== "v1") return null;
  if (hmac(SESSION_SECRET, `${k}.${v}.${userId}.${exp}`) !== sig) return null;
  if (Number(exp) * 1000 < Date.now()) return null;
  const id = Number(userId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function getAdminId(): Promise<number | null> {
  const jar = await cookies();
  return verifySession("admin", jar.get(ADMIN_COOKIE)?.value);
}

export async function getPortalUserId(): Promise<number | null> {
  const jar = await cookies();
  return verifySession("portal", jar.get(PORTAL_COOKIE)?.value);
}

export function sessionCookieOptions(kind: "admin" | "portal") {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
    name: kind === "admin" ? ADMIN_COOKIE : PORTAL_COOKIE,
  };
}

export function clearCookieOptions(kind: "admin" | "portal") {
  return { ...sessionCookieOptions(kind), maxAge: 0 };
}
