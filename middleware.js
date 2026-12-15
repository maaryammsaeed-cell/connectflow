import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/app/lib/constants";

// Dashboard ke liye session cookie ka hona zaroori hai.
// Asli token verification dashboard page mein hoti hai.
export function middleware(request) {
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (hasSession) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
