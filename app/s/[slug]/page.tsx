import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSiteTemplate } from "@/lib/site-templates";
import Storefront from "./storefront";
import { isModuleEnabled, type SiteModule } from "@/lib/industry-config";
import PublicRequestForm from "./request-form";

export const dynamic = "force-dynamic";

export default async function PublicWebsitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const website = await prisma.website.findFirst({ where: { slug, status: "PUBLISHED" }, include: { business: { include: { products: { where: { isActive: true }, orderBy: { name: "asc" }, take: 200 } } } } });
  if (!website) notFound();
  const template = getSiteTemplate(website.templateId);
  const content = (website.content && typeof website.content === "object" ? website.content : {}) as { heroTitle?: string; description?: string; phone?: string; address?: string; services?: {title:string}[]; courses?: {title:string}[] };
  const sections = template?.sections || ["صفحه اصلی", "درباره ما", "خدمات", "تماس با ما"];
  const enabledModules = website.enabledModules as SiteModule[];
  const hasStorefront = isModuleEnabled(enabledModules, "PRODUCTS") && isModuleEnabled(enabledModules, "ORDERS");
  const healthDataRestricted = website.industryType === "CLINIC";
  const hasInquiry = !healthDataRestricted && isModuleEnabled(enabledModules, "INQUIRIES");
  const hasBooking = !healthDataRestricted && isModuleEnabled(enabledModules, "BOOKINGS");
  let privacyPolicyUrl: string | null = null;
  if (website.privacyPolicyUrl) { try { const policy = new URL(website.privacyPolicyUrl); if (policy.protocol === "https:") privacyPolicyUrl = policy.toString(); } catch { privacyPolicyUrl = null; } }
  return <main className="public-site" dir="rtl">
    <header><strong>{website.title}</strong><nav>{sections.slice(1).map(section=><a key={section} href="#contact">{section}</a>)}</nav></header>
    <section className={"public-hero " + website.templateId}><span>به وب‌سایت {website.business.name} خوش آمدید</span><h1>{content.heroTitle || website.title}</h1><p>{content.description || website.business.description || "برای آشنایی با خدمات و محصولات ما با ما در ارتباط باشید."}</p><a href="#contact">ارتباط با ما</a></section>
    {!hasStorefront && content.services?.length ? <section className="public-sections"><h2>خدمات و محصولات</h2><div>{content.services.map((item,index)=><article key={index}><h3>{item.title}</h3></article>)}</div></section> : null}{!hasStorefront && content.courses?.length ? <section className="public-sections"><h2>دوره‌های آموزشی</h2><div>{content.courses.map((item,index)=><article key={index}><h3>{item.title}</h3></article>)}</div></section> : null}
    <section className="public-sections"><h2>{hasStorefront ? "محصولات فروشگاه" : "خدمات و توانمندی‌های ما"}</h2>{hasStorefront ? <Storefront slug={website.slug} privacyPolicyUrl={privacyPolicyUrl} products={website.business.products.map(product=>({id:product.id,name:product.name,price:product.price,salePrice:product.salePrice,stock:product.stock,imageUrl:product.imageUrl,category:product.category,description:product.description}))}/> : <div>{(template?.features || ["معرفی مجموعه", "خدمات", "پشتیبانی"]).map(feature=><article key={feature}><h3>{feature}</h3><p>برای دریافت اطلاعات بیشتر با مجموعه ما تماس بگیرید.</p></article>)}</div>}</section>
    {(hasInquiry || hasBooking) && (privacyPolicyUrl ? <PublicRequestForm slug={website.slug} hasInquiry={hasInquiry} hasBooking={hasBooking} privacyPolicyUrl={privacyPolicyUrl} /> : <section className="admin-note"><p>فرم درخواست و رزرو تا زمان ثبت سیاست حریم خصوصی اختصاصی این کسب‌وکار غیرفعال است.</p></section>)}
    <footer id="contact"><h2>راه‌های ارتباطی</h2><p>{website.business.name}</p>{(content.phone || website.business.phone) && <p>تلفن: {content.phone || website.business.phone}</p>}{content.address && <p>نشانی: {content.address}</p>}{privacyPolicyUrl&&<p><a href={privacyPolicyUrl} target="_blank" rel="noreferrer">سیاست حریم خصوصی این کسب‌وکار</a></p>}<small>ساخته‌شده با DENASIL</small></footer>
  </main>;
}
