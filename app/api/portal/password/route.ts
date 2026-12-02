import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { readJsonBody } from "@/lib/request-body";

export async function PATCH(request: Request) {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: "ابتدا وارد حساب شوید." }, { status: 401 });
    const session = await verifySession(token);
    const userId = String(session.sub || "");
    if (!userId || session.role !== "CUSTOMER") return NextResponse.json({ error: "دسترسی مجاز نیست." }, { status: 403 });
    const parsed = await readJsonBody(request, 8 * 1024);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    const currentPassword = String(parsed.data.currentPassword || "");
    const newPassword = String(parsed.data.newPassword || "");
    if (currentPassword.length < 1 || currentPassword.length > 200 || newPassword.length < 10 || newPassword.length > 200) {
      return NextResponse.json({ error: "رمز فعلی را وارد کنید و برای رمز جدید حداقل ۱۰ نویسه در نظر بگیرید." }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, passwordHash: true } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return NextResponse.json({ error: "رمز عبور فعلی صحیح نیست." }, { status: 401 });
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    return NextResponse.json({ ok: true, message: "رمز عبور با موفقیت تغییر کرد." });
  } catch {
    return NextResponse.json({ error: "تغییر رمز عبور انجام نشد." }, { status: 500 });
  }
}
