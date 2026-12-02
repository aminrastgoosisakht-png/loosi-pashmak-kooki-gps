import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/request-body";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const parsedBody = await readJsonBody(request, 8 * 1024);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.error }, { status: parsedBody.status });
    const body = parsedBody.data;
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (!email || email.length > 254 || !password || password.length > 200) {
      return NextResponse.json({ error: "ایمیل و رمز عبور را وارد کنید." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !["SUPER_ADMIN", "PLATFORM_SUPPORT"].includes(user.platformRole) ||
        !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json({ error: "اطلاعات ورود صحیح نیست." }, { status: 401 });
    }

    const token = await createSession(user);
    const response = NextResponse.json({ ok: true, redirectTo: "/admin" });
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/", maxAge: 60 * 60 * 8
    });
    return response;
  } catch {
    return NextResponse.json({ error: "خطا در ورود. تنظیمات سرور و پایگاه داده را بررسی کنید." }, { status: 500 });
  }
}
