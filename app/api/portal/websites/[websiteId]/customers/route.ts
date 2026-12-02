import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export async function GET(_request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: "ابتدا وارد حساب شوید." }, { status: 401 });
    const session = await verifySession(token);
    const userId = String(session.sub || "");
    if (!userId || session.role !== "CUSTOMER") return NextResponse.json({ error: "دسترسی مجاز نیست." }, { status: 403 });
    const { websiteId } = await context.params;
    const membership = await prisma.businessUser.findFirst({
      where: { userId, business: { websites: { some: { id: websiteId } } } },
      select: { businessId: true, role: true, business: { select: { websites: { where: { id: websiteId }, select: { enabledModules: true } } } } }
    });
    if (!membership || !["OWNER", "ADMIN", "STAFF"].includes(membership.role)) {
      return NextResponse.json({ error: "به پرونده مشتریان این وب‌سایت دسترسی ندارید." }, { status: 403 });
    }
    const modules = membership.business.websites[0]?.enabledModules || [];
    if (!modules.includes("ORDERS") && !modules.includes("INQUIRIES") && !modules.includes("BOOKINGS")) {
      return NextResponse.json({ error: "ماژول مشتریان برای این وب‌سایت فعال نیست." }, { status: 403 });
    }
    const scope = { businessId: membership.businessId, websiteId };
    const [orderGroups, deliveredGroups, requestGroups] = await Promise.all([
      prisma.storeOrder.groupBy({ by: ["customerPhone"], where: scope, _count: { _all: true }, _max: { createdAt: true } }),
      prisma.storeOrder.groupBy({ by: ["customerPhone"], where: { ...scope, status: "DELIVERED" }, _sum: { total: true } }),
      prisma.customerRequest.groupBy({ by: ["customerPhone"], where: scope, _count: { _all: true }, _max: { createdAt: true } })
    ]);
    const phones = Array.from(new Set([...orderGroups.map(x => x.customerPhone), ...requestGroups.map(x => x.customerPhone)]));
    if (!phones.length) return NextResponse.json({ customers: [], stats: { totalCustomers: 0, totalOrders: 0, deliveredRevenue: 0, totalRequests: 0 } });
    const [latestOrders, latestRequests] = await Promise.all([
      prisma.storeOrder.findMany({ where: { ...scope, customerPhone: { in: phones } }, orderBy: { createdAt: "desc" }, take: 1000, select: { customerPhone: true, customerName: true, createdAt: true } }),
      prisma.customerRequest.findMany({ where: { ...scope, customerPhone: { in: phones } }, orderBy: { createdAt: "desc" }, take: 1000, select: { customerPhone: true, customerName: true, createdAt: true } })
    ]);
    const names = new Map<string, { name: string; date: Date }>();
    for (const row of [...latestOrders, ...latestRequests]) {
      const current = names.get(row.customerPhone);
      if (!current || row.createdAt > current.date) names.set(row.customerPhone, { name: row.customerName, date: row.createdAt });
    }
    const ordersByPhone = new Map(orderGroups.map(x => [x.customerPhone, x]));
    const deliveredByPhone = new Map(deliveredGroups.map(x => [x.customerPhone, x._sum.total || 0]));
    const requestsByPhone = new Map(requestGroups.map(x => [x.customerPhone, x]));
    const customers = phones.map(phone => {
      const orders = ordersByPhone.get(phone), requests = requestsByPhone.get(phone);
      const lastOrder = orders?._max.createdAt || null, lastRequest = requests?._max.createdAt || null;
      const lastSeen = !lastOrder ? lastRequest : !lastRequest ? lastOrder : lastOrder > lastRequest ? lastOrder : lastRequest;
      return { phone, name: names.get(phone)?.name || "مشتری", orderCount: orders?._count._all || 0, deliveredRevenue: deliveredByPhone.get(phone) || 0, requestCount: requests?._count._all || 0, lastSeen };
    }).sort((a,b) => new Date(b.lastSeen || 0).getTime() - new Date(a.lastSeen || 0).getTime()).slice(0, 500);
    return NextResponse.json({ customers, stats: {
      totalCustomers: phones.length,
      totalOrders: orderGroups.reduce((sum, x) => sum + x._count._all, 0),
      deliveredRevenue: deliveredGroups.reduce((sum, x) => sum + (x._sum.total || 0), 0),
      totalRequests: requestGroups.reduce((sum, x) => sum + x._count._all, 0)
    } });
  } catch {
    return NextResponse.json({ error: "دریافت پرونده مشتریان انجام نشد." }, { status: 500 });
  }
}
