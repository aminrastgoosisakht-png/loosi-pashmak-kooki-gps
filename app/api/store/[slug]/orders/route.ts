import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  let idempotencyKey = "";
  try {
    const contentType = request.headers.get("content-type") || "";
    const contentLengthHeader = request.headers.get("content-length");
    const contentLength = contentLengthHeader === null ? null : Number(contentLengthHeader);
    if (!contentType.toLowerCase().includes("application/json")) return NextResponse.json({ error: "نوع درخواست معتبر نیست." }, { status: 415 });
    if (contentLength !== null && Number.isFinite(contentLength) && contentLength > 32 * 1024) return NextResponse.json({ error: "حجم اطلاعات سفارش بیش از حد مجاز است." }, { status: 413 });
    if (!request.body) return NextResponse.json({ error: "بدنه سفارش خالی است." }, { status: 400 });
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let bodySize = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bodySize += value.byteLength;
      if (bodySize > 32 * 1024) {
        await reader.cancel();
        return NextResponse.json({ error: "حجم اطلاعات سفارش بیش از حد مجاز است." }, { status: 413 });
      }
      chunks.push(value);
    }
    const bodyBytes = new Uint8Array(bodySize);
    let offset = 0;
    for (const chunk of chunks) {
      bodyBytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    let body: any;
    try {
      body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bodyBytes));
    } catch {
      return NextResponse.json({ error: "ساختار اطلاعات سفارش معتبر نیست." }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "ساختار اطلاعات سفارش معتبر نیست." }, { status: 400 });
    const { slug } = await context.params;
    const website = await prisma.website.findFirst({ where: { slug, status: "PUBLISHED", templateId: "store" }, select: { id: true, businessId: true } });
    if (!website) return NextResponse.json({ error: "فروشگاه پیدا نشد یا هنوز منتشر نشده است." }, { status: 404 });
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
      return tx.storeOrder.create({ data: {
        businessId: website.businessId, websiteId: website.id, orderNumber, idempotencyKey, customerName, customerPhone, deliveryAddress, note: note || null,
        subtotal, total: subtotal,
        items: { create: lines.map(line => ({ productId: line.product.id, productName: line.product.name, quantity: line.quantity, unitPrice: line.unitPrice, lineTotal: line.lineTotal })) }
      }, include: { items: true } });
    });
    return NextResponse.json({ ok: true, order: { orderNumber: order.orderNumber, total: order.total } }, { status: 201 });
  } catch (error) {
    if (idempotencyKey && error && typeof error === "object" && "code" in error && error.code === "P2002") {
      const { slug: retrySlug } = await context.params;
      const retryWebsite = await prisma.website.findFirst({ where: { slug: retrySlug, status: "PUBLISHED", templateId: "store" }, select: { id: true } });
      const previous = retryWebsite ? await prisma.storeOrder.findFirst({ where: { websiteId: retryWebsite.id, idempotencyKey }, select: { orderNumber: true, total: true } }) : null;
      if (previous) return NextResponse.json({ ok: true, order: previous, repeated: true }, { status: 200 });
    }
    const message = error instanceof Error ? error.message : "";
    if (message === "PRODUCT_UNAVAILABLE") return NextResponse.json({ error: "یکی از کالاها دیگر در دسترس نیست؛ سبد را تازه‌سازی کنید." }, { status: 409 });
    if (message.startsWith("INSUFFICIENT_STOCK:")) return NextResponse.json({ error: "موجودی کافی نیست: " + message.split(":").slice(1).join(":") }, { status: 409 });
    if (message === "ORDER_TOTAL_INVALID") return NextResponse.json({ error: "مبلغ سفارش بیش از حد مجاز است." }, { status: 400 });
    return NextResponse.json({ error: "ثبت سفارش انجام نشد؛ دوباره تلاش کنید." }, { status: 500 });
  }
}
