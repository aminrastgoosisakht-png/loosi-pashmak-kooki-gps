import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { siteTemplates } from "@/lib/site-templates";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  try {
    const session = await verifySession(token);
    if (!session.sub || !["SUPER_ADMIN", "PLATFORM_SUPPORT"].includes(String(session.role))) redirect("/login");
  } catch { redirect("/login"); }

  return <main className="admin-page">
    <header className="admin-header"><Link href="/admin" className="brand-mark">D</Link><div><b>DENASIL</b><small>کتابخانه قالب‌های سایت</small></div><Link href="/admin">بازگشت به پیشخوان</Link></header>
    <section className="admin-welcome"><span className="eyebrow">WEBSITE BUILDER</span><h1>قالب‌های آماده DENASIL</h1><p>قالب مناسب را بر اساس نوع فعالیت مشتری انتخاب کنید. ساختار هر قالب قابل توسعه و شخصی‌سازی است.</p></section>
    <section className="template-grid">
      {siteTemplates.map((template) => <article className="template-card" key={template.id}>
        <div className={"template-preview " + template.id}><span>DENASIL</span><b>{template.title}</b><small>پیش‌نمایش ساختاری قالب</small><div className="preview-lines"><i/><i/><i/></div></div>
        <div className="template-body"><span className="badge">{template.category}</span><h2>{template.title}</h2><p>{template.description}</p>
          <h3>صفحات پیشنهادی</h3><ul>{template.sections.map(section=><li key={section}>{section}</li>)}</ul>
          <h3>امکانات پایه</h3><ul>{template.features.map(feature=><li key={feature}>{feature}</li>)}</ul>
          <div className="template-id">شناسه فنی: {template.id}</div>
        </div>
      </article>)}
    </section>
    <p className="template-notice">این مرحله، کتابخانه و ساختار سه قالب پایه را فراهم می‌کند. اتصال قالب به کسب‌وکار، ویرایش محتوا و انتشار عمومی در مراحل بعدی تکمیل می‌شود.</p>
  </main>;
}
