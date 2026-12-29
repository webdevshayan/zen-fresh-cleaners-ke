import { NextRequest, NextResponse } from "next/server";

/**
 * Fast edge check: bounce requests without a session cookie. Full cryptographic
 * verification happens server-side in layouts/pages/APIs — this only avoids
 * rendering protected shells for obviously anonymous visitors.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAdminArea = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const isPortalArea =
    pathname.startsWith("/portal") &&
    pathname !== "/portal/login" &&
    pathname !== "/portal/register";

  if (isAdminArea && !req.cookies.get("zfc_admin")?.value) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    return NextResponse.redirect(url);
  }
  if (isPortalArea && !req.cookies.get("zfc_portal")?.value) {
    const url = req.nextUrl.clone();
    url.pathname = "/portal/login";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/portal/:path*"],
};
