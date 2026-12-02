"use client";
import { FormEvent, useState } from "react";
import { industryOptions, type IndustryType } from "@/lib/industry-config";

type Created = { businessId: string; loginEmail: string; initialPassword: string; message: string };
export default function BusinessesPage() {
  const [name,setName]=useState(""); const [email,setEmail]=useState("");
  const [industryType,setIndustryType]=useState<IndustryType>("SERVICES");
  const [phone,setPhone]=useState(""); const [templateId,setTemplateId]=useState("corporate");
  const [error,setError]=useState(""); const [created,setCreated]=useState<Created|null>(null); const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setCreated(null);
    try {
      const r=await fetch("/api/admin/businesses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,email,industryType,phone,templateId})});
      const d=await r.json(); if(!r.ok)setError(d.error||"ثبت انجام نشد."); else {setCreated(d);setName("");setEmail("");setPhone("");}
    } catch {setError("ارتباط با سرور برقرار نشد.");} finally {setBusy(false);}
  }
  const selected=industryOptions.find(x=>x.id===industryType)!;
  return <main className="admin-page">
    <header className="admin-header"><div className="brand-mark">D</div><div><b>DENASIL</b><small>مدیریت کسب‌وکارها</small></div><a href="/admin" className="back-link">بازگشت به پیشخوان</a></header>
    <section className="admin-welcome"><span className="eyebrow">BUSINESS ONBOARDING</span><h1>ثبت کسب‌وکار جدید</h1><p>نوع فعالیت را انتخاب کنید تا ماژول‌های متناسب به‌صورت پیش‌فرض فعال شوند.</p></section>
    <form className="business-form" onSubmit={submit}>
      <label>نام کسب‌وکار</label><input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="مثلاً: صنایع دنا"/>
      <label>ایمیل مدیر کسب‌وکار</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="manager@example.com"/>
      <label>نوع کسب‌وکار</label><select value={industryType} onChange={e=>setIndustryType(e.target.value as IndustryType)}>{industryOptions.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select>
      <div className="admin-note"><b>ماژول‌هایی که فعال می‌شوند:</b><p>{selected.modules.map(id=>({CONTENT:"محتوا",CATALOG:"کاتالوگ",PRODUCTS:"محصولات",ORDERS:"سفارش‌ها",BOOKINGS:"رزرو و نوبت‌دهی",INQUIRIES:"درخواست و استعلام",CRM:"مدیریت مشتریان",INVENTORY:"انبار",QUOTATIONS:"پیش‌فاکتور",COURSES:"دوره‌ها",PROPERTY_LISTINGS:"فایل املاک",REPAIR_JOBS:"پرونده تعمیرات"}[id])).join("، ")}</p></div>
      <p className="module-roadmap-note">امکاناتی مانند CRM پیشرفته، فایل املاک، مدیریت دوره‌ها، پیش‌فاکتور صنعتی و پرونده تعمیرات در مراحل بعدی توسعه فعال می‌شوند و فعلاً به‌عنوان قابلیت عملیاتی نمایش داده نمی‌شوند.</p>
      <label>قالب اولیه وب‌سایت</label><select value={templateId} onChange={e=>setTemplateId(e.target.value)}><option value="corporate">شرکتی و خدماتی</option><option value="store">فروشگاهی</option><option value="industrial">صنعتی و تولیدی</option></select>
      <label>شماره تماس (اختیاری)</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="شماره تماس"/>
      <button disabled={busy}>{busy?"در حال ایجاد...":"ایجاد کسب‌وکار و حساب مدیر"}</button>{error&&<div className="form-error">{error}</div>}
    </form>
    {created&&<section className="credential-box"><h2>کسب‌وکار با موفقیت ایجاد شد</h2><p>{created.message}</p><div><span>ایمیل ورود</span><b dir="ltr">{created.loginEmail}</b></div><div><span>رمز اولیه</span><b dir="ltr">{created.initialPassword}</b></div><div><span>شناسه کسب‌وکار</span><b dir="ltr">{created.businessId}</b></div><p className="warning-text">این رمز را همین حالا در جای امن ذخیره و به مدیر مشتری تحویل دهید. پس از بستن یا تازه‌سازی صفحه، دوباره نمایش داده نمی‌شود.</p><a href="/portal/login">رفتن به صفحه ورود مشتری ←</a></section>}
  </main>;
}