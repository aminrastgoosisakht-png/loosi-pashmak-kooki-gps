import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { siteTemplates } from "@/lib/site-templates";
import WebsiteEditor from "./website-editor";
import { moduleTitles, type SiteModule } from "@/lib/industry-config";

export const dynamic = "force-dynamic";

export default async function WebsiteEditPage({ params }: { params: Promise<{ websiteId: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/portal/login");
  let userId = "";
  try {
    const session = await verifySession(token);
    userId = String(session.sub || "");
    if (!userId || session.role !== "CUSTOMER") redirect("/portal/login");
  } catch { redirect("/portal/login"); }

  const { websiteId } = await params;
  const website = await prisma.website.findFirst({
    where: { id: websiteId, business: { users: { some: { userId } } } },
    include: { business: true }
  });
  if (!website) notFound();
  const membership = await prisma.businessUser.findUnique({
    where: { userId_businessId: { userId, businessId: website.businessId } },
    select: { role: true }
  });
  if (!membership || !["OWNER", "ADMIN", "EDITOR"].includes(membership.role)) notFound();

  const content = (website.content && typeof website.content === "object" ? website.content : {}) as { heroTitle?: string; description?: string; phone?: string };
  const modules = website.enabledModules as SiteModule[];
  return <main className="admin-page">
    <header className="admin-header"><Link href="/portal" className="brand-mark">D</Link><div><b>DENASIL</b><small>ویرایش وب‌سایت</small></div><Link href="/portal">بازگشت به پنل</Link></header>
    <section className="admin-welcome"><span className="eyebrow">WEBSITE CONTENT EDITOR</span><h1>ویرایش وب‌سایت {website.title}</h1><p>اطلاعات را تغییر دهید و پیش‌نمایش را بررسی کنید. سایت تا زمان انتشار عمومی نیست.</p></section>
    <section className="admin-note"><h2>نوع کسب‌وکار: {website.industryType}</h2><p>امکانات فعال این وب‌سایت:</p><div className="portal-actions">{modules.map(module=><span className="portal-action" key={module}>{moduleTitles[module]}</span>)}</div></section><div className="portal-actions">{modules.includes("PRODUCTS")&&<Link href={"/portal/sites/"+website.id+"/products"} className="portal-action">مدیریت محصولات و اسکن بارکد ←</Link>}{modules.includes("ORDERS")&&<Link href={"/portal/sites/"+website.id+"/orders"} className="portal-action">مدیریت سفارش‌ها ←</Link>}{([ "OWNER", "ADMIN", "STAFF" ].includes(membership.role)&&(modules.includes("ORDERS")||modules.includes("INQUIRIES")||modules.includes("BOOKINGS")))&&<Link href={"/portal/sites/"+website.id+"/customers"} className="portal-action">پرونده مشتریان ←</Link>}{(["OWNER", "ADMIN", "STAFF"].includes(membership.role)&&(modules.includes("INQUIRIES")||modules.includes("BOOKINGS")))&&<Link href={"/portal/sites/"+website.id+"/requests"} className="portal-action">مدیریت درخواست‌ها و رزروها ←</Link>}</div><WebsiteEditor websiteId={website.id} initial={{ title: website.title, templateId: website.templateId, privacyPolicyUrl: website.privacyPolicyUrl || "", heroTitle: content.heroTitle || website.title, description: content.description || website.business.description || "به وب‌سایت ما خوش آمدید.", phone: content.phone || website.business.phone || "" }} templates={siteTemplates.map(t=>({id:t.id,title:t.title}))} canPublish={["OWNER", "ADMIN"].includes(membership.role)} />
    <div className="admin-note"><h2>وضعیت انتشار: {website.status === "PUBLISHED" ? "منتشرشده" : "پیش‌نویس"}</h2><p>نشانی آزمایشی: /s/{website.slug} — این نشانی تا قبل از انتشار عمومی قابل مشاهده نیست.</p></div>
  </main>;
}
