"use client";
import { useEffect, useMemo, useState } from "react";
type Customer = { phone: string; name: string; orderCount: number; deliveredRevenue: number; requestCount: number; lastSeen: string | null };
type Stats = { totalCustomers: number; totalOrders: number; deliveredRevenue: number; totalRequests: number };
export default function CustomerManager({ websiteId }: { websiteId: string }) {
  const [customers,setCustomers] = useState<Customer[]>([]);
  const [stats,setStats] = useState<Stats>({totalCustomers:0,totalOrders:0,deliveredRevenue:0,totalRequests:0});
  const [query,setQuery] = useState("");
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  async function refresh() {
    setLoading(true); setError("");
    try { const response=await fetch("/api/portal/websites/"+websiteId+"/customers"); const data=await response.json(); if(!response.ok) throw new Error(data.error||"دریافت مشتریان ناموفق بود."); setCustomers(data.customers); setStats(data.stats); }
    catch(e) { setError(e instanceof Error?e.message:"خطا در دریافت اطلاعات"); }
    finally { setLoading(false); }
  }
  useEffect(()=>{void refresh();},[websiteId]);
  const filtered=useMemo(()=>customers.filter(c=>(c.name+" "+c.phone).toLowerCase().includes(query.toLowerCase())),[customers,query]);
  function exportCsv() {
    const quote=(v:unknown)=>{const s=String(v??"");const safe=["=","+","@","-","\t","\r"].includes(s[0]||"")?"'"+s:s;return '"'+safe.replace(/"/g,'""')+'"';};
    const rows=[["نام مشتری","شماره تلفن","تعداد سفارش","مبلغ سفارش‌های تحویل‌شده (تومان)","تعداد درخواست","آخرین فعالیت"],...filtered.map(c=>[c.name,c.phone,c.orderCount,c.deliveredRevenue,c.requestCount,c.lastSeen?new Date(c.lastSeen).toISOString():""])];
    const blob=new Blob(["\uFEFF"+rows.map(r=>r.map(quote).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="DENASIL-customers.csv";a.click();URL.revokeObjectURL(url);
  }
  return <section className="request-manager" dir="rtl">
    <div className="inventory-summary"><b>مشتریان: {stats.totalCustomers.toLocaleString("fa-IR")}</b><b>سفارش‌ها: {stats.totalOrders.toLocaleString("fa-IR")}</b><b>درخواست‌ها: {stats.totalRequests.toLocaleString("fa-IR")}</b><b>فروش تحویل‌شده: {stats.deliveredRevenue.toLocaleString("fa-IR")} تومان</b></div>
    <div className="product-filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجوی نام یا شماره تلفن مشتری..."/><button type="button" onClick={()=>void refresh()}>به‌روزرسانی</button><button type="button" disabled={!filtered.length} onClick={exportCsv}>خروجی مشتریان (CSV)</button></div>
    {error&&<div className="form-error">{error}</div>}
    {loading?<p>در حال دریافت پرونده مشتریان...</p>:!filtered.length?<div className="admin-note"><p>مشتری‌ای با این مشخصات پیدا نشد.</p></div>:filtered.map(c=><article className="request-card" key={c.phone}><div className="request-card-head"><b>{c.name}</b><a href={"tel:"+c.phone} dir="ltr">{c.phone}</a></div><p><a href={"/portal/sites/"+websiteId+"/customers/"+encodeURIComponent(c.phone)}>مشاهده سوابق کامل مشتری ←</a></p><p>تعداد سفارش‌ها: {c.orderCount.toLocaleString("fa-IR")} — تعداد درخواست‌ها: {c.requestCount.toLocaleString("fa-IR")}</p><p>مبلغ سفارش‌های تحویل‌شده: {c.deliveredRevenue.toLocaleString("fa-IR")} تومان</p><small>آخرین فعالیت: {c.lastSeen?new Date(c.lastSeen).toLocaleString("fa-IR"):"—"}</small></article>)}
    <p className="product-note">پرونده‌ها بر اساس شماره تلفن تجمیع می‌شوند. در این نسخه امکان ویرایش یا حذف اطلاعات مشتری وجود ندارد؛ فقط داده‌های ثبت‌شده در سفارش‌ها و درخواست‌های همین وب‌سایت نمایش داده می‌شود.</p>
  </section>;
}
