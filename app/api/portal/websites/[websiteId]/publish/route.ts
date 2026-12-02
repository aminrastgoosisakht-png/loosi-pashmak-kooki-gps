import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export async function POST(_request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: "ابتدا وارد حساب شوید." }, { status: 401 });
    const session = await verifySession(token);
    const userId = String(session.sub || "");
    if (!userId || session.role !== "CUSTOMER") return NextResponse.json({ error: "دسترسی مجاز نیست." }, { status: 403 });
    const { websiteId } = await context.params;
    const membership = await prisma.businessUser.findFirst({
      where: { userId, business: { websites: { some: { id: websiteId } } } }, select: { businessId: true, role: true }
    });
    if (!membership || !["OWNER", "ADMIN"].includes(membership.role)) return NextResponse.json({ error: "فقط مالک یا مدیر می‌تواند سایت را منتشر کند." }, { status: 403 });
    const updated = await prisma.website.updateMany({
      where: { id: websiteId, businessId: membership.businessId },
      data: { status: "PUBLISHED", publishedAt: new Date() }
    });
    if (!updated.count) return NextResponse.json({ error: "وب‌سایت پیدا نشد." }, { status: 404 });
    const website = await prisma.website.findFirst({
      where: { id: websiteId, businessId: membership.businessId },
      select: { slug: true }
    });
    if (!website) return NextResponse.json({ error: "وب‌سایت پیدا نشد." }, { status: 404 });
    return NextResponse.json({ ok: true, url: "/s/" + website.slug });
  } catch {
    return NextResponse.json({ error: "انتشار سایت انجام نشد." }, { status: 500 });
  }
}
