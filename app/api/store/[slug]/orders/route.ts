import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/request-body";
import { isModuleEnabled, type SiteModule } from "@/lib/industry-config";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  let idempotencyKey = "";
  try {
    const parsedBody = await readJsonBody(request, 32 * 1024);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.error }, { status: parsedBody.status });
    const body = parsedBody.data;
    if (body.privacyAccepted !== true) return NextResponse.json({ error: "برای ثبت سفارش، اطلاعیه حریم خصوصی را مطالعه و تأیید کنید." }, { status: 400 });
    const { slug } = await context.params;
    const website = await prisma.website.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true, businessId: true, enabledModules: true, privacyPolicyUrl: true, industryType: true } });
    if (!website) return NextResponse.json({ error: "وب‌سایت پیدا نشد یا هنوز منتشر نشده است." }, { status: 404 });
    if (website.industryType === "CLINIC") return NextResponse.json({ error: "ثبت داده‌های مرتبط با سلامت تا تکمیل الزامات حقوقی و امنیتی غیرفعال است." }, { status: 403 });
    if (!website.privacyPolicyUrl) return NextResponse.json({ error: "ثبت اطلاعات تا زمان انتشار سیاست حریم خصوصی این کسب‌وکار غیرفعال است." }, { status: 403 });
    try { const policy = new URL(website.privacyPolicyUrl); if (policy.protocol !== "https:" || !policy.hostname) throw new Error("INVALID_POLICY_URL"); }
    catch { return NextResponse.json({ error: "پیوند سیاست حریم خصوصی این کسب‌وکار معتبر نیست." }, { status: 403 }); }
    const enabledModules = website.enabledModules as SiteModule[];
    if (!isModuleEnabled(enabledModules, "PRODUCTS") || !isModuleEnabled(enabledModules, "ORDERS")) {
      return NextResponse.json({ error: "امکان ثبت سفارش در این وب‌سایت فعال نیست." }, { status: 403 });
    }
    idempotencyKey = String(body.idempotencyKey || "").trim();
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(idempotencyKey)) return NextResponse.json({ error: "شناسه یکتای سفارش معتبر نیست؛ صفحه را تازه‌سازی کنید." }, { status: 400 });
    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();
    const deliveryAddress = String(body.deliveryAddress || "").trim();
    const note = String(body.note || "").trim();
    if (customerName.length < 2 || customerName.length > 100) return NextResponse.json({ error: "نام مشتری را درست وارد کنید." }, { status: 400 });
    if (!/^[+0-9۰-۹٠-٩()\-\s]{8,20}$/.test(customerPhone)) return NextResponse.json({ error: "شماره تماس معتبر وارد کنید." }, { status: 400 });
    if (deliveryAddress.length < 8 || deliveryAddress.length > 1000 || note.length > 500) return NextResponse.json({ error: "نشانی یا توضیحات سفارش معتبر نیست." }, { status: 400 });
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 50) return NextResponse.json({ error: "سبد خرید خالی یا بیش از حد بزرگ است." }, { status: 400 });
    const quantities = new Map<string, number>();
    for (const row of body.items) {
      const id = String(row?.productId || "");
      const quantity = Number(row?.quantity);
      if (!id || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) return NextResponse.json({ error: "تعداد یا شناسه یکی از کالاها نامعتبر است." }, { status: 400 });
      quantities.set(id, (quantities.get(id) || 0) + quantity);
    }
    if ([...quantities.values()].some(q => q > 99)) return NextResponse.json({ error: "حداکثر تعداد هر کالا ۹۹ عدد است." }, { status: 400 });
    const order = await prisma.$transaction(async tx => {
      const previous = await tx.storeOrder.findUnique({ where: { websiteId_idempotencyKey: { websiteId: website.id, idempotencyKey } } });
      if (previous) return previous;
      const ids = [...quantities.keys()];
      const products = await tx.product.findMany({ where: { id: { in: ids }, businessId: website.businessId, isActive: true } });
      if (products.length !== ids.length) throw new Error("PRODUCT_UNAVAILABLE");
      const lines = products.map(product => {
        const quantity = quantities.get(product.id)!;
        if (product.stock < quantity) throw new Error("INSUFFICIENT_STOCK:" + product.name);
        const unitPrice = product.salePrice ?? product.price;
        return { product, quantity, unitPrice, lineTotal: unitPrice * quantity };
      });
      const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
      if (!Number.isSafeInteger(subtotal) || subtotal > 2_000_000_000) throw new Error("ORDER_TOTAL_INVALID");
      for (const line of lines) {
        const changed = await tx.product.updateMany({ where: { id: line.product.id, businessId: website.businessId, stock: { gte: line.quantity } }, data: { stock: { decrement: line.quantity } } });
        if (!changed.count) throw new Error("INSUFFICIENT_STOCK:" + line.product.name);
      }
      const orderNumber = "DN" + randomBytes(8).toString("hex").toUpperCase();
      const createdOrder = await tx.storeOrder.create({ data: {
        businessId: website.businessId, websiteId: website.id, orderNumber, idempotencyKey, customerName, customerPhone, deliveryAddress, note: note || null,
        privacyNoticeVersion: "2026-12-02-v1", privacyNoticeAcceptedAt: new Date(),
        subtotal, total: subtotal,
        items: { create: lines.map(line => ({ productId: line.product.id, productName: line.product.name, quantity: line.quantity, unitPrice: line.unitPrice, lineTotal: line.lineTotal })) }
      }, include: { items: true } });
      await tx.inventoryMovement.createMany({ data: lines.map(line => ({
        businessId: website.businessId, productId: line.product.id, productName: line.product.name,
        type: "SALE", quantity: line.quantity, balanceAfter: line.product.stock - line.quantity,
        referenceId: createdOrder.id, note: "کسر موجودی بابت سفارش " + orderNumber
      })) });
      return createdOrder;
    });
    return NextResponse.json({ ok: true, order: { orderNumber: order.orderNumber, total: order.total } }, { status: 201 });
  } catch (error) {
    if (idempotencyKey && error && typeof error === "object" && "code" in error && error.code === "P2002") {
      const { slug: retrySlug } = await context.params;
      const retryWebsite = await prisma.website.findFirst({ where: { slug: retrySlug, status: "PUBLISHED" }, select: { id: true, enabledModules: true } });
      const retryModules = (retryWebsite?.enabledModules || []) as SiteModule[];
      const previous = retryWebsite && isModuleEnabled(retryModules, "PRODUCTS") && isModuleEnabled(retryModules, "ORDERS")
        ? await prisma.storeOrder.findFirst({ where: { websiteId: retryWebsite.id, idempotencyKey }, select: { orderNumber: true, total: true } })
        : null;
      if (previous) return NextResponse.json({ ok: true, order: previous, repeated: true }, { status: 200 });
    }
    const message = error instanceof Error ? error.message : "";
    if (message === "PRODUCT_UNAVAILABLE") return NextResponse.json({ error: "یکی از کالاها دیگر در دسترس نیست؛ سبد را تازه‌سازی کنید." }, { status: 409 });
    if (message.startsWith("INSUFFICIENT_STOCK:")) return NextResponse.json({ error: "موجودی کافی نیست: " + message.split(":").slice(1).join(":") }, { status: 409 });
    if (message === "ORDER_TOTAL_INVALID") return NextResponse.json({ error: "مبلغ سفارش بیش از حد مجاز است." }, { status: 400 });
    return NextResponse.json({ error: "ثبت سفارش انجام نشد؛ دوباره تلاش کنید." }, { status: 500 });
  }
}
