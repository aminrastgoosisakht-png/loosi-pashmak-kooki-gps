import { NextResponse } from "next/server";
import { CustomerRequestStatus } from "@prisma/client";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { readJsonBody } from "@/lib/request-body";

async function access(websiteId: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return { error: "ابتدا وارد حساب شوید.", status: 401 as const };
  const session = await verifySession(token);
  const userId = String(session.sub || "");
  if (!userId || session.role !== "CUSTOMER") return { error: "دسترسی مجاز نیست.", status: 403 as const };
  const membership = await prisma.businessUser.findFirst({
    where: { userId, business: { websites: { some: { id: websiteId } } } },
    select: { businessId: true, role: true, business: { select: { websites: { where: { id: websiteId }, select: { enabledModules: true } } } } }
  });
  if (!membership || !["OWNER", "ADMIN", "STAFF"].includes(membership.role)) {
    return { error: "به درخواست‌های این کسب‌وکار دسترسی ندارید.", status: 403 as const };
  }
  const enabled = membership.business.websites[0]?.enabledModules || [];
  if (!enabled.includes("INQUIRIES") && !enabled.includes("BOOKINGS")) return { error: "ماژول درخواست‌ها و رزروها فعال نیست.", status: 403 as const };
  return { businessId: membership.businessId, role: membership.role };
}

export async function GET(_request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const member = await access(websiteId);
    if ("error" in member) return NextResponse.json({ error: member.error }, { status: member.status });
    const requests = await prisma.customerRequest.findMany({
      where: { websiteId, businessId: member.businessId },
      orderBy: { createdAt: "desc" },
      take: 200
    });
    return NextResponse.json({ requests });
  } catch {
    return NextResponse.json({ error: "دریافت درخواست‌ها انجام نشد." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const member = await access(websiteId);
    if ("error" in member) return NextResponse.json({ error: member.error }, { status: member.status });
    const parsed = await readJsonBody(request, 8 * 1024);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    const id = String(parsed.data.id || "");
    const requestedStatus = String(parsed.data.status || "");
    const allowed = ["CONTACTED", "CONFIRMED", "COMPLETED", "CANCELLED"];
    if (!id || !allowed.includes(requestedStatus)) {
      return NextResponse.json({ error: "شناسه یا وضعیت درخواست معتبر نیست." }, { status: 400 });
    }
    const nextStatus = requestedStatus as CustomerRequestStatus;
    const result = await prisma.$transaction(async tx => {
      const current = await tx.customerRequest.findFirst({ where: { id, websiteId, businessId: member.businessId } });
      if (!current) throw new Error("NOT_FOUND");
      const transitions: Record<string, string[]> = {
        NEW: ["CONTACTED", "CONFIRMED", "CANCELLED"],
        CONTACTED: ["CONFIRMED", "COMPLETED", "CANCELLED"],
        CONFIRMED: ["COMPLETED", "CANCELLED"],
        COMPLETED: [],
        CANCELLED: []
      };
      if (!transitions[current.status]?.includes(nextStatus)) throw new Error("INVALID_TRANSITION");
      const changed = await tx.customerRequest.updateMany({
        where: { id, websiteId, businessId: member.businessId, status: current.status },
        data: { status: nextStatus }
      });
      if (changed.count !== 1) throw new Error("CONCURRENT_UPDATE");
      return tx.customerRequest.findFirst({ where: { id, websiteId, businessId: member.businessId } });
    });
    return NextResponse.json({ ok: true, request: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "NOT_FOUND") return NextResponse.json({ error: "درخواست پیدا نشد." }, { status: 404 });
    if (message === "INVALID_TRANSITION" || message === "CONCURRENT_UPDATE") return NextResponse.json({ error: "وضعیت درخواست هم‌زمان تغییر کرده یا این انتقال مجاز نیست." }, { status: 409 });
    return NextResponse.json({ error: "تغییر وضعیت درخواست انجام نشد." }, { status: 500 });
  }
}
