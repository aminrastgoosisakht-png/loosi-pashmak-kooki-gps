import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  try {
    const session = await verifySession(token);
    if (!session.sub || !["SUPER_ADMIN", "PLATFORM_SUPPORT"].includes(String(session.role))) redirect("/login");
  } catch { redirect("/login"); }

  const [businessCount, websiteCount, userCount] = await Promise.all([
    prisma.business.count(), prisma.website.count(), prisma.user.count()
  ]);

  return <main className="admin-page">
    <header className="admin-header"><div className="brand-mark">D</div><div><b>DENASIL</b><small>پنل مدیریت مرکزی</small></div>
      <form action="/api/auth/logout" method="post"><button formAction="/api/auth/logout">خروج از حساب</button></form>
    </header>
    <section className="admin-welcome"><span className="eyebrow">CONTROL CENTER</span><h1>پیشخوان مدیریت DENASIL</h1><p>وضعیت کلی اکوسیستم کسب‌وکارها</p></section>
    <section className="admin-stats">
      <article><strong>{businessCount}</strong><span>کسب‌وکار ثبت‌شده</span></article>
      <article><strong>{websiteCount}</strong><span>وب‌سایت ثبت‌شده</span></article>
      <article><strong>{userCount}</strong><span>حساب کاربری</span></article>
    </section>
    <div className="admin-actions"><a href="/admin/businesses">＋ ثبت کسب‌وکار جدید</a><a href="/admin/templates">مدیریت قالب‌های سایت ←</a><a href="/portal/login">صفحه ورود مشتری ←</a></div>
    <section className="admin-note"><h2>مدیریت کسب‌وکارها</h2><p>از بخش «ثبت کسب‌وکار جدید» می‌توانید کسب‌وکار، حساب مدیر مشتری و وب‌سایت اولیه را ایجاد کنید. پس از ورود مشتری، تنظیمات سایت و امکانات فعال آن از پنل اختصاصی مدیریت می‌شود.</p></section>
  </main>;
}
