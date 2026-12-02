import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CustomerDetail from "./customer-detail";
export const dynamic = "force-dynamic";
export default async function CustomerDetailPage({ params }: { params: Promise<{ websiteId: string; customerPhone: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/portal/login");
  let userId = "";
  try { const session = await verifySession(token); userId = String(session.sub || ""); if (!userId || session.role !== "CUSTOMER") redirect("/portal/login"); } catch { redirect("/portal/login"); }
  const { websiteId, customerPhone } = await params;
  let phone = "";
  try { phone = decodeURIComponent(customerPhone); } catch { notFound(); }
  if (!/^[0-9+().\-\s]{5,24}$/.test(phone) || !/\d{5,}/.test(phone)) notFound();
  const website = await prisma.website.findFirst({ where: { id: websiteId, business: { users: { some: { userId } } } }, include: { business: true } });
  if (!website || (!website.enabledModules.includes("ORDERS") && !website.enabledModules.includes("INQUIRIES") && !website.enabledModules.includes("BOOKINGS"))) notFound();
  const membership = await prisma.businessUser.findUnique({ where: { userId_businessId: { userId, businessId: website.businessId } }, select: { role: true } });
  if (!membership || !["OWNER","ADMIN","STAFF"].includes(membership.role)) notFound();
  return <main className="admin-page"><header className="admin-header"><Link href="/portal" className="brand-mark">D</Link><div><b>DENASIL</b><small>جزئیات پرونده مشتری</small></div><Link href={"/portal/sites/"+websiteId+"/customers"}>فهرست مشتریان</Link></header><section className="admin-welcome"><span className="eyebrow">CUSTOMER HISTORY</span><h1>سوابق مشتری</h1><p>{website.business.name} — {phone}</p></section><CustomerDetail websiteId={websiteId} phone={phone}/></main>;
}
