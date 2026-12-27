import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/app/lib/constants";

// Dashboard ke liye session cookie ka hona zaroori hai.
// Asli token verification dashboard page mein hoti hai.
export function middleware(request) {
  // Public demo dashboard: hardcoded sample data, no login required.
  if (
    request.nextUrl.pathname === "/dashboard" &&
    request.nextUrl.searchParams.get("demo") === "true"
  ) {
    return NextResponse.next();
  }

  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (hasSession) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
