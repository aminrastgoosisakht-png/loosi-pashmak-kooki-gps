import { createHash, timingSafeEqual } from "crypto";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSiteTemplate } from "@/lib/site-templates";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "پیش‌نمایش اختصاصی وب‌سایت | DENASIL",
  robots: { index: false, follow: false },
};

export default async function BusinessPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ slug }, { token }] = await Promise.all([params, searchParams]);
  if (!token || token.length < 30 || token.length > 100) notFound();

  const website = await prisma.website.findUnique({
    where: { slug },
    select: {
      id: true, title: true, slug: true, templateId: true, industryType: true, status: true,
      content: true, previewTokenHash: true, previewExpiresAt: true,
      business: { select: { name: true, category: true } },
    },
  });
  if (!website?.previewTokenHash || !website.previewExpiresAt || website.previewExpiresAt <= new Date() || website.status === "PUBLISHED" || website.status === "SUSPENDED") notFound();

  const suppliedHash = createHash("sha256").update(token).digest();
  const storedHash = Buffer.from(website.previewTokenHash, "hex");
  if (storedHash.length !== suppliedHash.length || !timingSafeEqual(storedHash, suppliedHash)) notFound();

  const template = getSiteTemplate(website.templateId);
  const content = website.content && typeof website.content === "object"
    ? website.content as { heroTitle?: string; description?: string; phone?: string; address?: string; services?: {title:string}[]; courses?: {title:string}[] }
    : {};
  const sections = template?.sections ?? ["صفحه اصلی", "درباره ما", "خدمات", "تماس با ما"];

  return (
    <main className="public-site" dir="rtl">
      <div className="admin-note" style={{ margin: "16px auto", maxWidth: 1100 }}>
        <strong>پیش‌نمایش اختصاصی DENASIL</strong>
        <p>این نسخه برای بررسی طراحی و ساختار است؛ هنوز سایت منتشر نشده و اطلاعات واقعی مجموعه باید توسط مالک تکمیل و تأیید شود.</p>
      </div>
      <header><strong>{website.title}</strong><span>{website.business.category ?? "وب‌سایت کسب‌وکار"}</span></header>
      <section className={"public-hero " + website.templateId}>
        <span>پیش‌نمایش وب‌سایت {website.business.name}</span>
        <h1>{content.heroTitle || website.title}</h1>
        <p>{content.description || "متن معرفی مجموعه پس از دریافت و تأیید مالک تکمیل می‌شود."}</p>{content.phone && <p>تلفن عمومی: {content.phone}</p>}{content.address && <p>نشانی: {content.address}</p>}
        <span className="eyebrow">نسخه نمایشی — منتشرنشده</span>
      </section>
      {content.services?.length ? <section className="public-sections"><h2>خدمات و محصولات</h2><div>{content.services.map((item,index)=><article key={index}><h3>{item.title}</h3></article>)}</div></section> : null}{content.courses?.length ? <section className="public-sections"><h2>دوره‌های آموزشی</h2><div>{content.courses.map((item,index)=><article key={index}><h3>{item.title}</h3></article>)}</div></section> : null}
      <section className="public-sections">
        <h2>ساختار پیشنهادی وب‌سایت</h2>
        <div>{sections.map((section) => <article key={section}><h3>{section}</h3><p>محتوای اختصاصی این بخش پس از تأیید کسب‌وکار تکمیل می‌شود.</p></article>)}</div>
      </section>
      <section className="public-sections">
        <h2>امکانات قالب انتخاب‌شده</h2>
        <div>{(template?.features ?? []).map((feature) => <article key={feature}><h3>{feature}</h3><p>این قابلیت در طراحی پیش‌نمایش در نظر گرفته شده است؛ فعال‌سازی عملیاتی آن به تکمیل ماژول مربوط نیاز دارد.</p></article>)}</div>
      </section>
      <footer><p>{website.business.name}</p><small>پیش‌نمایش خصوصی و زمان‌دار — ساخته‌شده با DENASIL</small></footer>
    </main>
  );
}
