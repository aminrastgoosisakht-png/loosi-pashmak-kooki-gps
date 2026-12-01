import { NextResponse } from "next/server";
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
    select: { businessId: true, role: true }
  });
  if (!membership || !["OWNER", "ADMIN", "EDITOR", "STAFF"].includes(membership.role)) return { error: "به این فهرست محصولات دسترسی ندارید.", status: 403 as const };
  return { businessId: membership.businessId, role: membership.role };
}

function validateProduct(item: any) {
  const name = String(item?.name ?? "").trim();
  const barcode = String(item?.barcode ?? "").trim().replace(/\s/g, "");
  const description = String(item?.description ?? "").trim();
  const price = Number(item?.price ?? 0);
  const stock = Number(item?.stock ?? 0);
  if (name.length < 2 || name.length > 160 || barcode.length > 64 || description.length > 1000 ||
      !Number.isSafeInteger(price) || price < 0 || price > 2_000_000_000 ||
      !Number.isSafeInteger(stock) || stock < 0 || stock > 10_000_000) return null;
  return { name, barcode: barcode || null, description: description || null, price, stock };
}

export async function GET(_request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const result = await access(websiteId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    const products = await prisma.product.findMany({ where: { businessId: result.businessId }, orderBy: { updatedAt: "desc" }, take: 500 });
    return NextResponse.json({ products });
  } catch { return NextResponse.json({ error: "دریافت محصولات انجام نشد." }, { status: 500 }); }
}

export async function POST(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params;
    const result = await access(websiteId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    if (!["OWNER", "ADMIN", "EDITOR"].includes(result.role)) return NextResponse.json({ error: "اجازه ثبت محصول ندارید." }, { status: 403 });
    const body = await request.json();
    if (Array.isArray(body.products)) {
      if (body.products.length < 1 || body.products.length > 500) return NextResponse.json({ error: "در هر نوبت بین ۱ تا ۵۰۰ محصول وارد کنید." }, { status: 400 });
      const products = body.products.map(validateProduct);
      if (products.some((item: any) => item === null)) return NextResponse.json({ error: "حداقل یکی از ردیف‌ها اطلاعات نامعتبر دارد. نام، قیمت و موجودی را بررسی کنید." }, { status: 400 });
      const seen = new Set<string>();
      for (const item of products as Array<{ name: string; barcode: string | null; description: string | null; price: number; stock: number }>) {
        if (item.barcode && seen.has(item.barcode)) return NextResponse.json({ error: "در فایل، بارکد تکراری وجود دارد: " + item.barcode }, { status: 400 });
        if (item.barcode) seen.add(item.barcode);
      }
      const resultCount = await prisma.product.createMany({ data: (products as Array<{ name: string; barcode: string | null; description: string | null; price: number; stock: number }>).map(item => ({ ...item, businessId: result.businessId })), skipDuplicates: true });
      return NextResponse.json({ ok: true, created: resultCount.count, skipped: products.length - resultCount.count });
    }
    const productData = validateProduct(body);
    if (!productData) return NextResponse.json({ error: "نام، بارکد، قیمت یا موجودی را بررسی کنید." }, { status: 400 });
    const product = await prisma.product.create({ data: { ...productData, businessId: result.businessId } });
    return NextResponse.json({ ok: true, product }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "این بارکد قبلاً برای محصول دیگری در همین کسب‌وکار ثبت شده است." }, { status: 409 });
    return NextResponse.json({ error: "ثبت محصول انجام نشد." }, { status: 500 });
  }
}
