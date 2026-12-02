"use client";
import { FormEvent, useState } from "react";

type Props = {
  websiteId: string;
  initial: { title: string; templateId: string; privacyPolicyUrl: string; heroTitle: string; description: string; phone: string };
  templates: { id: string; title: string }[];
  canPublish: boolean;
};

export default function WebsiteEditor({ websiteId, initial, templates, canPublish }: Props) {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/portal/websites/" + websiteId, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) setError(data.error || "ذخیره انجام نشد.");
      else setMessage("تغییرات با موفقیت ذخیره شد.");
    } catch { setError("ارتباط با سرور برقرار نشد."); }
    finally { setBusy(false); }
  }
  async function publish() { setPublishing(true); setError(""); setMessage(""); try { const saveResponse = await fetch("/api/portal/websites/" + websiteId, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }); const saved = await saveResponse.json(); if (!saveResponse.ok) { setError(saved.error || "ابتدا ذخیره اطلاعات را بررسی کنید."); return; } const response = await fetch("/api/portal/websites/" + websiteId + "/publish", { method: "POST" }); const data = await response.json(); if (!response.ok) setError(data.error || "انتشار انجام نشد."); else { setPublishedUrl(data.url); setMessage("تغییرات ذخیره و وب‌سایت منتشر شد."); } } catch { setError("ارتباط با سرور برقرار نشد."); } finally { setPublishing(false); } }
  return <form className="business-form website-editor" onSubmit={submit}>
    <label>عنوان وب‌سایت</label><input required maxLength={100} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
    <label>قالب سایت</label><select value={form.templateId} onChange={e=>setForm({...form,templateId:e.target.value})}>{templates.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select>
    <label>عنوان اصلی صفحه اول</label><input required maxLength={140} value={form.heroTitle} onChange={e=>setForm({...form,heroTitle:e.target.value})}/>
    <label>توضیحات کسب‌وکار</label><textarea rows={5} maxLength={1200} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
    <label>شماره تماس نمایشی</label><input maxLength={40} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/>
    <label>پیوند سیاست حریم خصوصی کسب‌وکار (HTTPS)</label><input type="url" maxLength={500} placeholder="https://example.com/privacy" value={form.privacyPolicyUrl} onChange={e=>setForm({...form,privacyPolicyUrl:e.target.value})}/><small>پیش از انتشار عمومی و فعال‌سازی فرم سفارش، درخواست یا رزرو، باید سیاست اختصاصی کسب‌وکار را منتشر و پیوند آن را ثبت کنید.</small>
    {error && <div className="form-error">{error}</div>}{message && <div className="success-message">{message}</div>}
    <button disabled={busy}>{busy ? "در حال ذخیره..." : "ذخیره تغییرات"}</button>{canPublish && <button type="button" className="publish-button" disabled={publishing} onClick={publish}>{publishing ? "در حال انتشار..." : "انتشار عمومی وب‌سایت"}</button>}{publishedUrl && <a className="published-link" href={publishedUrl} target="_blank" rel="noreferrer">مشاهده وب‌سایت منتشرشده ←</a>}
  </form>;
}
