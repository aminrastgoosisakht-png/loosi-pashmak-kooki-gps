import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/request-body";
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
  if (!membership || !["OWNER", "ADMIN", "EDITOR", "STAFF"].includes(membership.role)) return { error: "به این فهرست محصولات دسترسی ندارید.", status: 403 as const };
  if (!membership.business.websites.some(site => site.enabledModules.includes("PRODUCTS"))) return { error: "ماژول محصولات برای این وب‌سایت فعال نیست.", status: 403 as const };
  return { businessId: membership.businessId, role: membership.role };
}

function validateProduct(item: any) {
  const name = String(item?.name ?? "").trim();
  const barcode = String(item?.barcode ?? "").trim().replace(/\s/g, "");
  const description = String(item?.description ?? "").trim();
  const category = String(item?.category ?? "").trim();
  const imageUrl = String(item?.imageUrl ?? "").trim();
  const price = Number(item?.price ?? 0);
  const salePrice = item?.salePrice === "" || item?.salePrice == null ? null : Number(item.salePrice);
  const stock = Number(item?.stock ?? 0);
  const lowStockThreshold = Number(item?.lowStockThreshold ?? 5);
  if (name.length < 2 || name.length > 160 || barcode.length > 64 || description.length > 1000 ||
      category.length > 80 || imageUrl.length > 1000 || (imageUrl && !/^https:\/\//i.test(imageUrl)) ||
      !Number.isSafeInteger(price) || price < 0 || price > 2_000_000_000 ||
      (salePrice !== null && (!Number.isSafeInteger(salePrice) || salePrice < 0 || salePrice >= price)) ||
      !Number.isSafeInteger(stock) || stock < 0 || stock > 10_000_000 ||
      !Number.isSafeInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 10_000_000) return null;
  return { name, barcode: barcode || null, description: description || null, category: category || null, imageUrl: imageUrl || null, price, salePrice, stock, lowStockThreshold };
}

export async function GET(_request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const result = await access(websiteId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    const url = new URL(_request.url);
    const search = (url.searchParams.get("q") || "").trim().slice(0, 100);
    const category = (url.searchParams.get("category") || "").trim().slice(0, 80);
    const stockFilter = url.searchParams.get("stock") || "all";
    const where: any = { businessId: result.businessId };
    if (search) where.OR = [{ name: { contains: search, mode: "insensitive" } }, { barcode: { contains: search } }];
    if (category) where.category = category;
    if (stockFilter === "out") where.stock = 0;
    const allMatching = await prisma.product.findMany({ where, orderBy: { updatedAt: "desc" }, take: stockFilter === "low" ? 10000 : 1000 });
    const lowStockProducts = allMatching.filter(product => product.stock <= product.lowStockThreshold);
    const products = stockFilter === "low" ? lowStockProducts.slice(0, 500) : allMatching.slice(0, 500);
    const stats = await prisma.product.aggregate({ where: { businessId: result.businessId }, _count: { _all: true }, _sum: { stock: true } });
    const allStock = await prisma.product.findMany({ where: { businessId: result.businessId }, select: { stock: true, lowStockThreshold: true }, take: 10000 });
    const actualLowStockCount = allStock.filter(product => product.stock <= product.lowStockThreshold).length;
    return NextResponse.json({ products, stats: { total: stats._count._all, units: stats._sum.stock || 0, lowStock: actualLowStockCount } });
  } catch { return NextResponse.json({ error: "دریافت محصولات انجام نشد." }, { status: 500 }); }
}

export async function POST(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const result = await access(websiteId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    if (!["OWNER", "ADMIN", "EDITOR"].includes(result.role)) return NextResponse.json({ error: "اجازه ثبت محصول ندارید." }, { status: 403 });
    const parsedBody = await readJsonBody(request, 512 * 1024);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.error }, { status: parsedBody.status });
    const body = parsedBody.data;
    if (Array.isArray(body.products)) {
      if (body.products.length < 1 || body.products.length > 500) return NextResponse.json({ error: "در هر نوبت بین ۱ تا ۵۰۰ محصول وارد کنید." }, { status: 400 });
      const products = body.products.map(validateProduct);
      if (products.some((item: any) => item === null)) return NextResponse.json({ error: "حداقل یکی از ردیف‌ها اطلاعات نامعتبر دارد. نام، قیمت و موجودی را بررسی کنید." }, { status: 400 });
      const seen = new Set<string>();
      for (const item of products as Array<{ barcode: string | null }>) {
        if (item.barcode && seen.has(item.barcode)) return NextResponse.json({ error: "در فایل، بارکد تکراری وجود دارد: " + item.barcode }, { status: 400 });
        if (item.barcode) seen.add(item.barcode);
      }
      const resultCount = await prisma.$transaction(async tx => {
        let created = 0;
        for (const item of products as Array<NonNullable<typeof products[number]>>) {
          if (item.barcode) {
            const duplicate = await tx.product.findFirst({ where: { businessId: result.businessId, barcode: item.barcode }, select: { id: true } });
            if (duplicate) continue;
          }
          const product = await tx.product.create({ data: { ...item, businessId: result.businessId } });
          if (product.stock > 0) await tx.inventoryMovement.create({ data: {
            businessId: result.businessId, productId: product.id, productName: product.name,
            type: "OPENING", quantity: product.stock, balanceAfter: product.stock, note: "موجودی اولیه هنگام ورود گروهی کالا"
          } });
          created++;
        }
        return created;
      });
      return NextResponse.json({ ok: true, created: resultCount, skipped: products.length - resultCount });
    }
    const productData = validateProduct(body);
    if (!productData) return NextResponse.json({ error: "اطلاعات محصول نامعتبر است؛ تصویر باید نشانی HTTPS داشته باشد." }, { status: 400 });
    const product = await prisma.$transaction(async tx => {
      const created = await tx.product.create({ data: { ...productData, businessId: result.businessId } });
      if (created.stock > 0) await tx.inventoryMovement.create({ data: {
        businessId: result.businessId, productId: created.id, productName: created.name,
        type: "OPENING", quantity: created.stock, balanceAfter: created.stock, note: "موجودی اولیه هنگام ثبت کالا"
      } });
      return created;
    });
    return NextResponse.json({ ok: true, product }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "این بارکد قبلاً برای محصول دیگری در همین کسب‌وکار ثبت شده است." }, { status: 409 });
    return NextResponse.json({ error: "ثبت محصول انجام نشد." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const result = await access(websiteId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    if (!["OWNER", "ADMIN", "EDITOR"].includes(result.role)) return NextResponse.json({ error: "اجازه ویرایش محصول ندارید." }, { status: 403 });
    const parsedBody = await readJsonBody(request, 512 * 1024);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.error }, { status: parsedBody.status });
    const body = parsedBody.data;
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "شناسه محصول مشخص نیست." }, { status: 400 });
    const productData = validateProduct(body);
    if (!productData) return NextResponse.json({ error: "اطلاعات محصول نامعتبر است." }, { status: 400 });
    const product = await prisma.$transaction(async tx => {
      const current = await tx.product.findFirst({ where: { id, businessId: result.businessId } });
      if (!current) throw new Error("NOT_FOUND");
      const updated = await tx.product.updateMany({ where: { id, businessId: result.businessId }, data: productData });
      if (updated.count !== 1) throw new Error("NOT_FOUND");
      if (current.stock !== productData.stock) {
        const incoming = productData.stock > current.stock;
        await tx.inventoryMovement.create({ data: {
          businessId: result.businessId, productId: id, productName: productData.name,
          type: incoming ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT",
          quantity: Math.abs(productData.stock - current.stock), balanceAfter: productData.stock,
          note: "اصلاح موجودی از فرم ویرایش کالا"
        } });
      }
      return tx.product.findFirst({ where: { id, businessId: result.businessId } });
    });
    return NextResponse.json({ ok: true, product });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") return NextResponse.json({ error: "محصول پیدا نشد." }, { status: 404 });
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "این بارکد برای محصول دیگری ثبت شده است." }, { status: 409 });
    return NextResponse.json({ error: "ویرایش محصول انجام نشد." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const result = await access(websiteId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    if (!["OWNER", "ADMIN"].includes(result.role)) return NextResponse.json({ error: "فقط مالک یا مدیر می‌تواند محصول را حذف کند." }, { status: 403 });
    const parsedBody = await readJsonBody(request, 512 * 1024);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.error }, { status: parsedBody.status });
    const body = parsedBody.data;
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "شناسه محصول مشخص نیست." }, { status: 400 });
    const deleted = await prisma.product.deleteMany({ where: { id, businessId: result.businessId } });
    if (!deleted.count) return NextResponse.json({ error: "محصول پیدا نشد." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "حذف محصول انجام نشد." }, { status: 500 }); }
}
