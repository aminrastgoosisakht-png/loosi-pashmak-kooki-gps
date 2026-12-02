"use client";
import {FormEvent,useEffect,useState} from "react";
import {industryOptions,type IndustryType} from "@/lib/industry-config";
import {siteTemplates,getRecommendedTemplate} from "@/lib/site-templates";

type Created={businessId:string;inviteUrl:string;previewUrl:string;previewExpiresAt:string;expiresAt:string;message:string;templateId:string};
type BusinessRow={
 id:string;name:string;slug:string;category:string|null;createdAt:string;
 websites:{id:string;title:string;slug:string;status:string;templateId:string;enabledModules:string[]}[];
 _count:{products:number;orders:number;requests:number};
};
const statusTitle:Record<string,string>={DRAFT:"پیش‌نویس",PREVIEW:"پیش‌نمایش",PUBLISHED:"منتشرشده",SUSPENDED:"تعلیق‌شده"};
export default function BusinessesPage(){
 const [name,setName]=useState("");const [description,setDescription]=useState("");const [publicPhone,setPublicPhone]=useState("");const [publicAddress,setPublicAddress]=useState("");const [offerings,setOfferings]=useState("");const [courses,setCourses]=useState("");const [industryType,setIndustryType]=useState<IndustryType>("SERVICES");const [templateId,setTemplateId]=useState("services");
 const [error,setError]=useState("");const [created,setCreated]=useState<Created|null>(null);const [busy,setBusy]=useState(false);
 const [businesses,setBusinesses]=useState<BusinessRow[]>([]);const [loading,setLoading]=useState(true);const [listError,setListError]=useState("");const [copied,setCopied]=useState(false);
 async function loadBusinesses(){
  setListError("");
  try{const response=await fetch("/api/admin/businesses",{cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"دریافت فهرست کسب‌وکارها انجام نشد.");setBusinesses(data.businesses||[]);}
  catch(e){setListError(e instanceof Error?e.message:"خطا در دریافت اطلاعات");}finally{setLoading(false);}
 }
 useEffect(()=>{void loadBusinesses();},[]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError("");setCreated(null);setCopied(false);
  try{
   const r=await fetch("/api/admin/businesses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,description,phone:publicPhone,address:publicAddress,offerings,courses,industryType,templateId})});
   const d=await r.json();if(!r.ok)setError(d.error||"ثبت انجام نشد.");else{setCreated({...d,inviteUrl:new URL(d.inviteUrl,window.location.origin).toString(),previewUrl:new URL(d.previewUrl,window.location.origin).toString()});setName("");setDescription("");setPublicPhone("");setPublicAddress("");setOfferings("");setCourses("");await loadBusinesses();}
  }catch{setError("ارتباط با سرور برقرار نشد.");}finally{setBusy(false);}
 }
 async function copyInvite(){if(!created)return;try{await navigator.clipboard.writeText(created.inviteUrl);setCopied(true);}catch{setCopied(false);}}
 const selected=industryOptions.find(x=>x.id===industryType)!;
 return <main className="admin-page">
  <header className="admin-header"><a href="/admin" className="brand-mark">D</a><div><b>DENASIL</b><small>مدیریت کسب‌وکارها</small></div><a href="/admin" className="back-link">بازگشت به پیشخوان</a></header>
  <section className="admin-welcome"><span className="eyebrow">PRIVACY-FIRST ONBOARDING</span><h1>مدیریت کسب‌وکارها</h1><p>ایجاد فضای کسب‌وکار و دعوت مالک؛ بدون دریافت اطلاعات حساب شخصی او توسط مدیر مرکزی.</p></section>
  <section className="admin-note"><h2>مرز دسترسی مدیر مرکزی</h2><p>در این پنل نام شخصی، ایمیل، شماره تماس، رمز عبور، سفارش‌های اشخاص یا پرونده مشتریان نمایش داده نمی‌شود. مالک کسب‌وکار خودش حسابش را می‌سازد و اطلاعات مشتریان فقط در محدوده همان کسب‌وکار قابل دسترسی است.</p></section>
  <section className="admin-note"><h2>ایجاد فضای کسب‌وکار</h2><p>نوع فعالیت را انتخاب کنید تا ماژول‌های متناسب به‌صورت پیش‌فرض فعال شوند. این مرحله هیچ حساب شخصی یا رمز عبوری ایجاد نمی‌کند.</p></section>
  <form className="business-form" onSubmit={submit}>
   <label>نام کسب‌وکار</label><input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="مثلاً: صنایع دنا"/>
   <label>معرفی کوتاه مجموعه (اختیاری)</label><textarea rows={3} maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="توضیح واقعی که مالک تأیید کرده است"/><label>شماره تماس عمومی مجموعه (اختیاری)</label><input maxLength={40} value={publicPhone} onChange={e=>setPublicPhone(e.target.value)} placeholder="شماره‌ای که مالک برای انتشار عمومی تأیید کرده"/><label>نشانی عمومی (اختیاری)</label><input maxLength={300} value={publicAddress} onChange={e=>setPublicAddress(e.target.value)} placeholder="نشانی قابل انتشار"/><label>خدمات یا محصولات (هر مورد در یک خط)</label><textarea rows={4} maxLength={2000} value={offerings} onChange={e=>setOfferings(e.target.value)} placeholder="موارد واقعی و تأییدشده"/><label>دوره‌های آموزشی (در صورت وجود)</label><textarea rows={3} maxLength={2000} value={courses} onChange={e=>setCourses(e.target.value)} placeholder="نام دوره‌ها؛ فقط موارد تأییدشده"/><label>نوع کسب‌وکار</label><select value={industryType} onChange={e=>{const next=e.target.value as IndustryType;setIndustryType(next);setTemplateId(getRecommendedTemplate(next));}}>{industryOptions.map(x=><option key={x.id} value={x.id} disabled={x.id==="CLINIC"}>{x.id==="CLINIC"?x.title+" — فعلاً غیرفعال":x.title}</option>)}</select>
   <div className="admin-note"><b>ماژول‌های پیش‌فرض:</b><p>{selected.modules.map(id=>({CONTENT:"محتوا",CATALOG:"کاتالوگ",PRODUCTS:"محصولات",ORDERS:"سفارش‌ها",BOOKINGS:"رزرو و نوبت‌دهی",INQUIRIES:"درخواست و استعلام",CRM:"مدیریت مشتریان",INVENTORY:"انبار",QUOTATIONS:"پیش‌فاکتور",COURSES:"دوره‌ها",PROPERTY_LISTINGS:"فایل املاک",REPAIR_JOBS:"پرونده تعمیرات"}[id])).join("، ")}</p></div>
   <p className="module-roadmap-note">CRM پیشرفته و برخی ماژول‌های تخصصی هنوز در حال توسعه‌اند و ممکن است همه امکانات آن‌ها فعال نباشد.</p>
   <label>قالب اولیه وب‌سایت</label><select value={templateId} onChange={e=>setTemplateId(e.target.value)}>{siteTemplates.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select><p className="module-roadmap-note">قالب پیشنهادی بر اساس صنف به‌صورت خودکار انتخاب می‌شود؛ در صورت نیاز می‌توانید آن را تغییر دهید. محتوای واقعی، عکس‌ها و قیمت‌ها باید از مالک دریافت شوند.</p>
   <button disabled={busy}>{busy?"در حال ایجاد...":"ایجاد فضای کسب‌وکار و پیوند دعوت مالک"}</button>{error&&<div className="form-error">{error}</div>}
  </form>
  {created&&<section className="credential-box"><h2>فضای کسب‌وکار ایجاد شد</h2><p>{created.message}</p><div><span>شناسه داخلی کسب‌وکار</span><b dir="ltr">{created.businessId}</b></div><div><span>اعتبار پیوند دعوت تا</span><b>{new Date(created.expiresAt).toLocaleString("fa-IR")}</b></div><label>پیوند یک‌بارمصرف برای مالک کسب‌وکار</label><input dir="ltr" readOnly value={created.inviteUrl}/><button type="button" onClick={copyInvite}>{copied?"پیوند کپی شد":"کپی پیوند دعوت"}</button><p className="warning-text">این پیوند را از مسیر امن مستقیماً به مالک بدهید؛ آن را باز نکنید، در پیام عمومی نفرستید و پس از تحویل نگه ندارید. مالک با این پیوند ایمیل و رمز شخصی خودش را ثبت می‌کند. پیوند پس از یک‌بار استفاده یا ۷۲ ساعت منقضی می‌شود.</p><div className="admin-note"><h3>پیش‌نمایش قابل ارسال به مشتری</h3><p>این پیوند فقط برای نمایش نسخه منتشرنشده است و ۱۴ روز اعتبار دارد.</p><a href={created.previewUrl} target="_blank" rel="noreferrer">باز کردن پیش‌نمایش اختصاصی ←</a><p dir="ltr" style={{overflowWrap:"anywhere"}}>{created.previewUrl}</p></div><a href="/portal/login">صفحه ورود مالک کسب‌وکار ←</a></section>}
  <section className="business-directory">
   <div className="section-head"><div><span className="eyebrow">OPERATIONAL DIRECTORY</span><h2>فهرست فنی کسب‌وکارها</h2></div><button type="button" onClick={()=>{setLoading(true);void loadBusinesses();}}>به‌روزرسانی</button></div>
   {listError&&<div className="form-error">{listError}</div>}
   {loading?<p>در حال دریافت فهرست...</p>:businesses.length===0?<div className="admin-note"><p>هنوز کسب‌وکاری ثبت نشده است.</p></div>:businesses.map(b=><article className="business-directory-card" key={b.id}>
    <div className="business-directory-head"><div><h3>{b.name}</h3><small>{b.category||"بدون دسته‌بندی"} · {new Date(b.createdAt).toLocaleDateString("fa-IR")}</small></div><span>{b.websites.some(w=>w.status==="PUBLISHED")?"دارای سایت منتشرشده":"سایت منتشرنشده"}</span></div>
    <div className="business-directory-stats"><span>وب‌سایت: {b.websites.length}</span><span>کالا: {b._count.products}</span><span>سفارش: {b._count.orders}</span><span>درخواست: {b._count.requests}</span></div>
    {b.websites.map(w=><div className="business-website-row" key={w.id}><span>{w.title} — {statusTitle[w.status]||w.status}</span>{w.status==="PUBLISHED"&&<a href={"/s/"+w.slug} target="_blank" rel="noreferrer">مشاهده سایت عمومی ←</a>}</div>)}
   </article>)}
  </section>
 </main>;
}
