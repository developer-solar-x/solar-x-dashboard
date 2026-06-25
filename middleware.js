import { NextResponse } from "next/server";

export function middleware(req) {
  const cookie = req.cookies.get("dashboard_auth");
  const isLoginPage = req.nextUrl.pathname === "/login";
  const isApiRoute = req.nextUrl.pathname.startsWith("/api");
  if (isApiRoute || isLoginPage) return NextResponse.next();
  if (!cookie || cookie.value !== process.env.DASHBOARD_PASSWORD) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
