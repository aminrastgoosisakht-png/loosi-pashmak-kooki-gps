import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSiteTemplate } from "@/lib/site-templates";

export const dynamic = "force-dynamic";

export default async function PublicWebsitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const website = await prisma.website.findFirst({ where: { slug, status: "PUBLISHED" }, include: { business: { include: { products: { where: { isActive: true }, orderBy: { name: "asc" }, take: 200 } } } } });
  if (!website) notFound();
  const template = getSiteTemplate(website.templateId);
  const content = (website.content && typeof website.content === "object" ? website.content : {}) as { heroTitle?: string; description?: string; phone?: string };
  const sections = template?.sections || ["صفحه اصلی", "درباره ما", "خدمات", "تماس با ما"];
  return <main className="public-site" dir="rtl">
    <header><strong>{website.title}</strong><nav>{sections.slice(1).map(section=><a key={section} href="#contact">{section}</a>)}</nav></header>
    <section className={"public-hero " + website.templateId}><span>به وب‌سایت {website.business.name} خوش آمدید</span><h1>{content.heroTitle || website.title}</h1><p>{content.description || website.business.description || "برای آشنایی با خدمات و محصولات ما با ما در ارتباط باشید."}</p><a href="#contact">ارتباط با ما</a></section>
    <section className="public-sections"><h2>{website.templateId === "store" ? "محصولات فروشگاه" : "خدمات و توانمندی‌های ما"}</h2><div>{website.templateId === "store" ? website.business.products.map(product=><article key={product.id} className="store-product-card">{product.imageUrl && <img src={product.imageUrl} alt={product.name} loading="lazy"/>}{product.category && <small className="store-product-category">{product.category}</small>}<h3>{product.name}</h3><p>{product.description || "برای دریافت اطلاعات بیشتر با فروشگاه تماس بگیرید."}</p><div className="store-price">{product.salePrice != null && <del>{product.price.toLocaleString("fa-IR")} تومان</del>}<strong>{(product.salePrice ?? product.price).toLocaleString("fa-IR")} تومان</strong>{product.salePrice != null && <small className="sale-badge">تخفیف</small>}</div>{product.stock > 0 ? <small>موجود</small> : <small>ناموجود</small>}</article>) : (template?.features || ["معرفی مجموعه", "خدمات", "پشتیبانی"]).map(feature=><article key={feature}><h3>{feature}</h3><p>برای دریافت اطلاعات بیشتر با مجموعه ما تماس بگیرید.</p></article>)}</div></section>
    <footer id="contact"><h2>راه‌های ارتباطی</h2><p>{website.business.name}</p>{(content.phone || website.business.phone) && <p>تلفن: {content.phone || website.business.phone}</p>}<small>ساخته‌شده با DENASIL</small></footer>
  </main>;
}
