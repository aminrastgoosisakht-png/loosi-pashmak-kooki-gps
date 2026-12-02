import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isPortal = pathname.startsWith("/portal") || pathname.startsWith("/api/portal");
  const isPortalApi = pathname.startsWith("/api/portal");
  const isPortalLogin = pathname === "/portal/login";
  const isPortalLoginApi = pathname === "/api/portal/login";

  // The customer login endpoint must be reachable without an existing session.
  // Authentication is performed by the route itself after validating credentials.
  if (isPortalLoginApi) return NextResponse.next();

  const token = request.cookies.get("denasil_session")?.value;

  // Login page must remain reachable without a session.
  if (isPortalLogin && !token) return NextResponse.next();

  if (!token) {
    if (isPortalApi) {
      return NextResponse.json({ error: "احراز هویت لازم است." }, { status: 401 });
    }
    return NextResponse.redirect(
      new URL(isPortal ? "/portal/login" : "/login", request.url)
    );
  }

  try {
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) throw new Error("Invalid secret");

    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret)
    );
    const allowed = isPortal
      ? payload.role === "CUSTOMER"
      : ["SUPER_ADMIN", "PLATFORM_SUPPORT"].includes(String(payload.role));

    if (!payload.sub || !allowed) throw new Error("Forbidden");

    if (isPortalLogin || pathname === "/login") {
      return NextResponse.redirect(new URL(isPortal ? "/portal" : "/admin", request.url));
    }

    return NextResponse.next();
  } catch {
    if (isPortalApi) {
      const response = NextResponse.json(
        { error: "نشست معتبر نیست." },
        { status: 401 }
      );
      response.cookies.delete("denasil_session");
      return response;
    }

    const response = NextResponse.redirect(
      new URL(isPortal ? "/portal/login" : "/login", request.url)
    );
    response.cookies.delete("denasil_session");
    return response;
  }
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/portal/:path*", "/api/portal/:path*"],
};
