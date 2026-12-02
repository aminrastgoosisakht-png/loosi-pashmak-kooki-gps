import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/request-body";
import { OrderStatus } from "@prisma/client";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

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
    return { error: "به سفارش‌های این فروشگاه دسترسی ندارید.", status: 403 as const };
  }
  const enabled = membership.business.websites[0]?.enabledModules || [];
  if (!enabled.includes("PRODUCTS") || !enabled.includes("ORDERS")) return { error: "ماژول سفارش‌ها برای این وب‌سایت فعال نیست.", status: 403 as const };
  return { businessId: membership.businessId, role: membership.role };
}

export async function GET(_request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const result = await access(websiteId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });

    const url = new URL(_request.url);
    const from = url.searchParams.get("from") || "";
    const to = url.searchParams.get("to") || "";
    const status = url.searchParams.get("status") || "ALL";
    const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(value + "T00:00:00.000Z").toISOString().slice(0, 10) === value;
    if ((from && !validDate(from)) || (to && !validDate(to)) || (from && to && from > to)) {
      return NextResponse.json({ error: "بازه تاریخ معتبر نیست." }, { status: 400 });
    }
    const statuses = ["NEW", "CONFIRMED", "PREPARING", "DELIVERED", "CANCELLED"];
    if (status !== "ALL" && !statuses.includes(status)) return NextResponse.json({ error: "وضعیت سفارش معتبر نیست." }, { status: 400 });
    const createdAt: { gte?: Date; lt?: Date } = {};
    if (from) createdAt.gte = new Date(from + "T00:00:00+03:30");
    if (to) { const until = new Date(to + "T00:00:00+03:30"); until.setUTCDate(until.getUTCDate() + 1); createdAt.lt = until; }
    const baseWhere = {
      businessId: result.businessId,
      websiteId,
      ...(from || to ? { createdAt } : {})
    };
    const where = { ...baseWhere, ...(status !== "ALL" ? { status: status as OrderStatus } : {}) };
    const [orders, totalCount, deliveredCount, deliveredRevenue, newCount, activeCount] = await Promise.all([
      prisma.storeOrder.findMany({ where, include: { items: true }, orderBy: { createdAt: "desc" }, take: 200 }),
      prisma.storeOrder.count({ where }),
      prisma.storeOrder.count({ where: { ...baseWhere, status: "DELIVERED" } }),
      prisma.storeOrder.aggregate({ where: { ...baseWhere, status: "DELIVERED" }, _sum: { total: true } }),
      prisma.storeOrder.count({ where: { ...baseWhere, status: "NEW" } }),
      prisma.storeOrder.count({ where: { ...baseWhere, status: { in: ["CONFIRMED", "PREPARING"] } } })
    ]);
    return NextResponse.json({ orders, stats: { totalCount, deliveredCount, deliveredRevenue: deliveredRevenue._sum.total || 0, newCount, activeCount } });
  } catch {
    return NextResponse.json({ error: "دریافت سفارش‌ها انجام نشد." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const result = await access(websiteId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });

    const parsedBody = await readJsonBody(request, 8 * 1024);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.error }, { status: parsedBody.status });
    const body = parsedBody.data;
    const id = String(body.id || "");
    const requestedStatus = String(body.status || "");
    const allowedStatuses = ["CONFIRMED", "PREPARING", "DELIVERED", "CANCELLED"];
    if (!id || !allowedStatuses.includes(requestedStatus)) {
      return NextResponse.json({ error: "وضعیت سفارش معتبر نیست." }, { status: 400 });
    }
    const status = requestedStatus as OrderStatus;

    const updated = await prisma.$transaction(async tx => {
      const order = await tx.storeOrder.findFirst({
        where: { id, websiteId, businessId: result.businessId },
        include: { items: true }
      });
      if (!order) throw new Error("NOT_FOUND");

      const transitions: Record<string, string[]> = {
        NEW: ["CONFIRMED", "CANCELLED"],
        CONFIRMED: ["PREPARING", "CANCELLED"],
        PREPARING: ["DELIVERED", "CANCELLED"],
        DELIVERED: [],
        CANCELLED: []
      };
      if (!transitions[order.status]?.includes(status)) throw new Error("INVALID_TRANSITION");

      // Claim the state transition atomically. Concurrent cancellation requests
      // cannot both restore the same stock.
      const changed = await tx.storeOrder.updateMany({
        where: { id, websiteId, businessId: result.businessId, status: order.status },
        data: { status }
      });
      if (changed.count !== 1) throw new Error("CONCURRENT_UPDATE");

      if (status === "CANCELLED") {
        for (const item of order.items) {
          if (item.productId) {
            const product = await tx.product.findFirst({ where: { id: item.productId, businessId: result.businessId } });
            if (product) {
              await tx.product.updateMany({
                where: { id: item.productId, businessId: result.businessId },
                data: { stock: { increment: item.quantity } }
              });
              await tx.inventoryMovement.create({ data: {
                businessId: result.businessId, productId: product.id, productName: item.productName,
                type: "SALE_RETURN", quantity: item.quantity, balanceAfter: product.stock + item.quantity,
                referenceId: order.id, note: "بازگشت موجودی بابت لغو سفارش " + order.orderNumber
              } });
            }
          }
        }
      }

      return tx.storeOrder.findFirst({
        where: { id, websiteId, businessId: result.businessId },
        include: { items: true }
      });
    });

    return NextResponse.json({ ok: true, order: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "NOT_FOUND") return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
    if (message === "INVALID_TRANSITION") return NextResponse.json({ error: "این تغییر وضعیت با مرحله فعلی سفارش سازگار نیست." }, { status: 409 });
    if (message === "CONCURRENT_UPDATE") return NextResponse.json({ error: "سفارش هم‌زمان توسط کاربر دیگری تغییر کرده است؛ فهرست را تازه‌سازی کنید." }, { status: 409 });
    return NextResponse.json({ error: "تغییر وضعیت سفارش انجام نشد." }, { status: 500 });
  }
}
