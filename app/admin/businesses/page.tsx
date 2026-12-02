"use client";
import { FormEvent, useEffect, useState } from "react";
import { industryOptions, type IndustryType } from "@/lib/industry-config";

type Created = { businessId: string; loginEmail: string; initialPassword: string; message: string };
type BusinessRow = {
  id: string; name: string; slug: string; category: string | null; phone: string | null; createdAt: string;
  websites: { id: string; title: string; slug: string; status: string; templateId: string; enabledModules: string[] }[];
  users: { role: string; user: { name: string; email: string } }[];
  _count: { products: number; orders: number; requests: number };
};
const statusTitle: Record<string,string> = { DRAFT:"پیش‌نویس", PREVIEW:"پیش‌نمایش", PUBLISHED:"منتشرشده", SUSPENDED:"تعلیق‌شده" };

export default function BusinessesPage() {
  const [name,setName]=useState(""); const [email,setEmail]=useState("");
  const [industryType,setIndustryType]=useState<IndustryType>("SERVICES");
  const [phone,setPhone]=useState(""); const [templateId,setTemplateId]=useState("corporate");
  const [error,setError]=useState(""); const [created,setCreated]=useState<Created|null>(null); const [busy,setBusy]=useState(false);
  const [businesses,setBusinesses]=useState<BusinessRow[]>([]); const [loading,setLoading]=useState(true); const [listError,setListError]=useState("");

  async function loadBusinesses() {
    setListError("");
    try {
      const response=await fetch("/api/admin/businesses",{cache:"no-store"});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"دریافت فهرست کسب‌وکارها انجام نشد.");
      setBusinesses(data.businesses||[]);
    } catch(e) { setListError(e instanceof Error?e.message:"خطا در دریافت اطلاعات"); }
    finally { setLoading(false); }
  }
  useEffect(()=>{ void loadBusinesses(); },[]);

  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setCreated(null);
    try {
      const r=await fetch("/api/admin/businesses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,email,industryType,phone,templateId})});
      const d=await r.json(); if(!r.ok)setError(d.error||"ثبت انجام نشد."); else {setCreated(d);setName("");setEmail("");setPhone("");await loadBusinesses();}
    } catch {setError("ارتباط با سرور برقرار نشد.");} finally {setBusy(false);}
  }
  const selected=industryOptions.find(x=>x.id===industryType)!;
  return <main className="admin-page">
    <header className="admin-header"><a href="/admin" className="brand-mark">D</a><div><b>DENASIL</b><small>مدیریت کسب‌وکارها</small></div><a href="/admin" className="back-link">بازگشت به پیشخوان</a></header>
    <section className="admin-welcome"><span className="eyebrow">BUSINESS ONBOARDING</span><h1>مدیریت کسب‌وکارها</h1><p>ثبت مشتری جدید و مشاهده وضعیت کسب‌وکارهای عضو سامانه.</p></section>
    <section className="admin-note"><h2>ثبت کسب‌وکار جدید</h2><p>نوع فعالیت را انتخاب کنید تا ماژول‌های متناسب به‌صورت پیش‌فرض فعال شوند.</p></section>
    <form className="business-form" onSubmit={submit}>
      <label>نام کسب‌وکار</label><input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="مثلاً: صنایع دنا"/>
      <label>ایمیل مدیر کسب‌وکار</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="manager@example.com"/>
      <label>نوع کسب‌وکار</label><select value={industryType} onChange={e=>setIndustryType(e.target.value as IndustryType)}>{industryOptions.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select>
      <div className="admin-note"><b>ماژول‌هایی که فعال می‌شوند:</b><p>{selected.modules.map(id=>({CONTENT:"محتوا",CATALOG:"کاتالوگ",PRODUCTS:"محصولات",ORDERS:"سفارش‌ها",BOOKINGS:"رزرو و نوبت‌دهی",INQUIRIES:"درخواست و استعلام",CRM:"مدیریت مشتریان",INVENTORY:"انبار",QUOTATIONS:"پیش‌فاکتور",COURSES:"دوره‌ها",PROPERTY_LISTINGS:"فایل املاک",REPAIR_JOBS:"پرونده تعمیرات"}[id])).join("، ")}</p></div>
      <p className="module-roadmap-note">CRM پیشرفته، فایل املاک، مدیریت دوره‌ها، پیش‌فاکتور صنعتی و پرونده تعمیرات هنوز در حال توسعه‌اند و فعلاً فعال نیستند.</p>
      <label>قالب اولیه وب‌سایت</label><select value={templateId} onChange={e=>setTemplateId(e.target.value)}><option value="corporate">شرکتی و خدماتی</option><option value="store">فروشگاهی</option><option value="industrial">صنعتی و تولیدی</option></select>
      <label>شماره تماس (اختیاری)</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="شماره تماس"/>
      <button disabled={busy}>{busy?"در حال ایجاد...":"ایجاد کسب‌وکار و حساب مدیر"}</button>{error&&<div className="form-error">{error}</div>}
    </form>
    {created&&<section className="credential-box"><h2>کسب‌وکار با موفقیت ایجاد شد</h2><p>{created.message}</p><div><span>ایمیل ورود</span><b dir="ltr">{created.loginEmail}</b></div><div><span>رمز اولیه</span><b dir="ltr">{created.initialPassword}</b></div><div><span>شناسه کسب‌وکار</span><b dir="ltr">{created.businessId}</b></div><p className="warning-text">این رمز را همین حالا در جای امن ذخیره و به مدیر مشتری تحویل دهید. پس از بستن یا تازه‌سازی صفحه، دوباره نمایش داده نمی‌شود.</p><a href="/portal/login">رفتن به صفحه ورود مشتری ←</a></section>}
    <section className="business-directory">
      <div className="section-head"><div><span className="eyebrow">CUSTOMER DIRECTORY</span><h2>فهرست کسب‌وکارهای ثبت‌شده</h2></div><button type="button" onClick={()=>{setLoading(true);void loadBusinesses();}}>به‌روزرسانی</button></div>
      {listError&&<div className="form-error">{listError}</div>}
      {loading?<p>در حال دریافت فهرست...</p>:businesses.length===0?<div className="admin-note"><p>هنوز کسب‌وکاری ثبت نشده است.</p></div>:businesses.map(b=><article className="business-directory-card" key={b.id}>
        <div className="business-directory-head"><div><h3>{b.name}</h3><small>{b.category||"بدون دسته‌بندی"} · {new Date(b.createdAt).toLocaleDateString("fa-IR")}</small></div><span>{b.websites.some(w=>w.status==="PUBLISHED")?"دارای سایت منتشرشده":"سایت منتشرنشده"}</span></div>
        <p>مدیر: {b.users.find(u=>u.role==="OWNER")?.user.name||"—"} · {b.users.find(u=>u.role==="OWNER")?.user.email||"—"}</p>
        <div className="business-directory-stats"><span>وب‌سایت: {b.websites.length}</span><span>کالا: {b._count.products}</span><span>سفارش: {b._count.orders}</span><span>درخواست: {b._count.requests}</span></div>
        {b.websites.map(w=><div className="business-website-row" key={w.id}><span>{w.title} — {statusTitle[w.status]||w.status}</span>{w.status==="PUBLISHED"&&<a href={"/s/"+w.slug} target="_blank" rel="noreferrer">مشاهده سایت ←</a>}</div>)}
      </article>)}
    </section>
  </main>;
}
