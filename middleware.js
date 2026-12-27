import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/app/lib/constants";

// Public demo dashboard: hardcoded sample data, no login required.
function isDemoPath(pathname) {
  return pathname === "/demo" || pathname.startsWith("/demo/");
}

// Old bookmarked demo links (/dashboard?demo=true) move to the public demo.
function demoRedirect(request) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname !== "/dashboard" || searchParams.get("demo") !== "true") {
    return null;
  }

  const demoUrl = new URL("/demo", request.url);
  for (const key of ["range", "from", "to"]) {
    const value = searchParams.get(key);
    if (value) demoUrl.searchParams.set(key, value);
  }
  return NextResponse.redirect(demoUrl);
}

export function middleware(request) {
  const { pathname } = request.nextUrl;

  if (isDemoPath(pathname)) return NextResponse.next();

  const demoResponse = demoRedirect(request);
  if (demoResponse) return demoResponse;

  // Real app pages need a session cookie; the page itself verifies the token.
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (hasSession) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/ai-assistant/:path*",
    "/inbox/:path*",
    "/leads/:path*",
    "/pipeline/:path*",
    "/reminders/:path*",
    "/team/:path*",
    "/automations/:path*",
    "/settings/:path*",
    "/contacts/:path*",
    "/templates/:path*",
    "/profile/:path*",
  ],
};
