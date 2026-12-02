import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export async function GET(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: "ابتدا وارد حساب شوید." }, { status: 401 });
    const session = await verifySession(token);
    const userId = String(session.sub || "");
    if (!userId || session.role !== "CUSTOMER") return NextResponse.json({ error: "دسترسی مجاز نیست." }, { status: 403 });

    const phone = new URL(request.url).searchParams.get("phone")?.trim() || "";
    if (!/^[0-9+().\-\s]{5,24}$/.test(phone) || !/\d{5,}/.test(phone)) {
      return NextResponse.json({ error: "شماره تلفن معتبر نیست." }, { status: 400 });
    }

    const { websiteId } = await context.params;
    const membership = await prisma.businessUser.findFirst({
      where: { userId, business: { websites: { some: { id: websiteId } } } },
      select: {
        businessId: true,
        role: true,
        business: { select: { websites: { where: { id: websiteId }, select: { enabledModules: true } } } }
      }
    });
    if (!membership || !["OWNER", "ADMIN", "STAFF"].includes(membership.role)) {
      return NextResponse.json({ error: "به پرونده مشتریان این وب‌سایت دسترسی ندارید." }, { status: 403 });
    }
    const modules = membership.business.websites[0]?.enabledModules || [];
    if (!modules.includes("ORDERS") && !modules.includes("INQUIRIES") && !modules.includes("BOOKINGS")) {
      return NextResponse.json({ error: "ماژول مشتریان برای این وب‌سایت فعال نیست." }, { status: 403 });
    }

    const scope = { businessId: membership.businessId, websiteId, customerPhone: phone };
    const [orders, requests] = await Promise.all([
      prisma.storeOrder.findMany({
        where: scope,
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true, orderNumber: true, status: true, subtotal: true, total: true,
          deliveryAddress: true, note: true, createdAt: true,
          items: { select: { productName: true, quantity: true, unitPrice: true, lineTotal: true } }
        }
      }),
      prisma.customerRequest.findMany({
        where: scope,
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true, type: true, status: true, subject: true, message: true,
          customerEmail: true, requestedAt: true, createdAt: true
        }
      })
    ]);
    return NextResponse.json({ phone, orders, requests, limits: { orders: 100, requests: 100 } });
  } catch {
    return NextResponse.json({ error: "دریافت سوابق مشتری انجام نشد." }, { status: 500 });
  }
}
