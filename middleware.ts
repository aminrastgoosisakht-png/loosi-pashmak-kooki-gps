import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("denasil_session")?.value;
  if (!token) return NextResponse.redirect(new URL("/login", request.url));
  try {
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) throw new Error("Invalid session configuration");
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    if (!payload.sub || !["SUPER_ADMIN", "PLATFORM_SUPPORT"].includes(String(payload.role))) throw new Error("Forbidden");
    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.delete("denasil_session");
    return response;
  }
}

export const config = { matcher: ["/admin/:path*"] };
