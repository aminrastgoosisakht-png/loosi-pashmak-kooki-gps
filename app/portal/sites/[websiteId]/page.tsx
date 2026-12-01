import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { siteTemplates } from "@/lib/site-templates";
import WebsiteEditor from "./website-editor";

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

  const content = (website.content && typeof website.content === "object" ? website.content : {}) as { heroTitle?: string; description?: string; phone?: string };
  return <main className="admin-page">
    <header className="admin-header"><Link href="/portal" className="brand-mark">D</Link><div><b>DENASIL</b><small>ویرایش وب‌سایت</small></div><Link href="/portal">بازگشت به پنل</Link></header>
    <section className="admin-welcome"><span className="eyebrow">WEBSITE CONTENT EDITOR</span><h1>ویرایش وب‌سایت {website.title}</h1><p>اطلاعات را تغییر دهید و پیش‌نمایش را بررسی کنید. سایت تا زمان انتشار عمومی نیست.</p></section>
    <div className="portal-actions"><Link href={"/portal/sites/"+website.id+"/products"} className="portal-action">مدیریت محصولات و اسکن بارکد ←</Link><Link href={"/portal/sites/"+website.id+"/orders"} className="portal-action">مدیریت سفارش‌ها ←</Link></div><WebsiteEditor websiteId={website.id} initial={{ title: website.title, templateId: website.templateId, heroTitle: content.heroTitle || website.title, description: content.description || website.business.description || "به وب‌سایت ما خوش آمدید.", phone: content.phone || website.business.phone || "" }} templates={siteTemplates.map(t=>({id:t.id,title:t.title}))} />
    <div className="admin-note"><h2>وضعیت انتشار: {website.status === "PUBLISHED" ? "منتشرشده" : "پیش‌نویس"}</h2><p>نشانی آزمایشی: /s/{website.slug} — این نشانی تا قبل از انتشار عمومی قابل مشاهده نیست.</p></div>
  </main>;
}
