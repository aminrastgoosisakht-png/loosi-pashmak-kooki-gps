import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CustomerManager from "./customer-manager";
export const dynamic = "force-dynamic";
export default async function CustomersPage({ params }: { params: Promise<{ websiteId: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/portal/login");
  let userId = "";
  try { const session = await verifySession(token); userId = String(session.sub || ""); if (!userId || session.role !== "CUSTOMER") redirect("/portal/login"); } catch { redirect("/portal/login"); }
  const { websiteId } = await params;
  const website = await prisma.website.findFirst({ where: { id: websiteId, business: { users: { some: { userId } } } }, include: { business: true } });
  if (!website || (!website.enabledModules.includes("ORDERS") && !website.enabledModules.includes("INQUIRIES") && !website.enabledModules.includes("BOOKINGS"))) notFound();
  const membership = await prisma.businessUser.findUnique({ where: { userId_businessId: { userId, businessId: website.businessId } }, select: { role: true } });
  if (!membership || !["OWNER", "ADMIN", "STAFF"].includes(membership.role)) notFound();
  return <main className="admin-page"><header className="admin-header"><Link href="/portal" className="brand-mark">D</Link><div><b>DENASIL</b><small>پرونده مشتریان</small></div><Link href={"/portal/sites/"+websiteId}>بازگشت به وب‌سایت</Link></header><section className="admin-welcome"><span className="eyebrow">CUSTOMER DIRECTORY</span><h1>مشتریان {website.business.name}</h1><p>سوابق سفارش و درخواست هر مشتری، بر اساس شماره تلفن تجمیع شده است.</p></section><CustomerManager websiteId={websiteId}/></main>;
}
