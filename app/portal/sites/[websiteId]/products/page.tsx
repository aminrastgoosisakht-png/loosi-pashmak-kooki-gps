import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ProductManager from "./product-manager";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ params }: { params: Promise<{ websiteId: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/portal/login");
  let userId = "";
  try {
    const session = await verifySession(token);
    userId = String(session.sub || "");
    if (!userId || session.role !== "CUSTOMER") redirect("/portal/login");
  } catch { redirect("/portal/login"); }
  const { websiteId } = await params;
  const website = await prisma.website.findFirst({ where: { id: websiteId, business: { users: { some: { userId } } } }, include: { business: true } });
  if (!website || !website.enabledModules.includes("PRODUCTS")) notFound();
  const membership = await prisma.businessUser.findUnique({ where: { userId_businessId: { userId, businessId: website.businessId } }, select: { role: true } });
  if (!membership) notFound();
  const products = await prisma.product.findMany({ where: { businessId: website.businessId }, orderBy: { updatedAt: "desc" }, take: 500 });
  const initialProducts = products.map(p => ({ id:p.id, name:p.name, barcode:p.barcode, price:p.price, salePrice:p.salePrice, stock:p.stock, lowStockThreshold:p.lowStockThreshold, description:p.description, category:p.category, imageUrl:p.imageUrl, isActive:p.isActive }));
  return <main className="admin-page">
    <header className="admin-header"><Link href="/portal" className="brand-mark">D</Link><div><b>DENASIL</b><small>مدیریت محصولات</small></div><Link href={"/portal/sites/"+websiteId+"/inventory"}>گردش و مدیریت انبار ←</Link><Link href={"/portal/sites/"+websiteId}>بازگشت به وب‌سایت</Link></header>
    <section className="admin-welcome"><span className="eyebrow">PRODUCT CATALOG</span><h1>محصولات {website.business.name}</h1><p>بارکد کالا را با دوربین موبایل اسکن کنید یا دستی وارد کنید؛ سپس نام، قیمت و موجودی را ثبت کنید.</p></section>
    <ProductManager websiteId={websiteId} initialProducts={initialProducts} canEdit={["OWNER","ADMIN","EDITOR"].includes(membership.role)} canDelete={["OWNER","ADMIN"].includes(membership.role)} />
  </main>;
}
