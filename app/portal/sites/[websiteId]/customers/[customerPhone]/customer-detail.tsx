"use client";
import { useEffect, useState } from "react";

type Order = {
  id: string; orderNumber: string; status: string; subtotal: number; total: number;
  deliveryAddress: string; note: string | null; createdAt: string;
  items: { productName: string; quantity: number; unitPrice: number; lineTotal: number }[];
};
type CustomerRequest = {
  id: string; type: string; status: string; subject: string | null; message: string | null;
  customerEmail: string | null; requestedAt: string | null; createdAt: string;
};
const orderLabels: Record<string,string> = { NEW:"جدید", CONFIRMED:"تأییدشده", PREPARING:"در حال آماده‌سازی", DELIVERED:"تحویل‌شده", CANCELLED:"لغوشده" };
const requestLabels: Record<string,string> = { INQUIRY:"درخواست مشاوره", BOOKING:"رزرو" };
const statusLabels: Record<string,string> = { NEW:"جدید", CONTACTED:"پیگیری‌شده", CONFIRMED:"تأییدشده", COMPLETED:"تکمیل‌شده", CANCELLED:"لغوشده" };
export default function CustomerDetail({ websiteId, phone }: { websiteId: string; phone: string }) {
  const [orders,setOrders] = useState<Order[]>([]);
  const [requests,setRequests] = useState<CustomerRequest[]>([]);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/portal/websites/"+websiteId+"/customers/detail?phone="+encodeURIComponent(phone))
      .then(async r => { const data=await r.json(); if(!r.ok) throw new Error(data.error||"دریافت سوابق ناموفق بود."); return data; })
      .then(data => { if(active) { setOrders(data.orders); setRequests(data.requests); } })
      .catch(e => { if(active) setError(e instanceof Error?e.message:"خطا در دریافت اطلاعات"); })
      .finally(() => { if(active) setLoading(false); });
    return () => { active=false; };
  },[websiteId,phone]);
  return <section className="request-manager" dir="rtl">
    <div className="product-filters"><a className="button" href={"/portal/sites/"+websiteId+"/customers"}>بازگشت به فهرست مشتریان</a><a href={"tel:"+phone}>تماس با مشتری: {phone}</a></div>
    {error&&<div className="form-error">{error}</div>}
    {loading?<p>در حال دریافت سوابق مشتری...</p>:<>
      <h2>سفارش‌ها ({orders.length.toLocaleString("fa-IR")})</h2>
      {!orders.length?<p className="admin-note">سفارشی ثبت نشده است.</p>:orders.map(o=><article className="request-card" key={o.id}>
        <div className="request-card-head"><b>سفارش {o.orderNumber}</b><span>{orderLabels[o.status]||o.status}</span></div>
        <p>تاریخ: {new Date(o.createdAt).toLocaleString("fa-IR")} — مبلغ: {o.total.toLocaleString("fa-IR")} تومان</p>
        <p>نشانی: {o.deliveryAddress}</p>
        {o.note&&<p>توضیحات: {o.note}</p>}
        <ul>{o.items.map((item,i)=><li key={i}>{item.productName} — {item.quantity.toLocaleString("fa-IR")} عدد × {item.unitPrice.toLocaleString("fa-IR")} = {item.lineTotal.toLocaleString("fa-IR")} تومان</li>)}</ul>
      </article>)}
      <h2>درخواست‌ها و رزروها ({requests.length.toLocaleString("fa-IR")})</h2>
      {!requests.length?<p className="admin-note">درخواستی ثبت نشده است.</p>:requests.map(r=><article className="request-card" key={r.id}>
        <div className="request-card-head"><b>{requestLabels[r.type]||r.type}</b><span>{statusLabels[r.status]||r.status}</span></div>
        <p>ثبت: {new Date(r.createdAt).toLocaleString("fa-IR")}{r.requestedAt?" — زمان درخواستی: "+new Date(r.requestedAt).toLocaleString("fa-IR"):""}</p>
        {r.subject&&<p>موضوع: {r.subject}</p>}{r.message&&<p>{r.message}</p>}{r.customerEmail&&<p>ایمیل: {r.customerEmail}</p>}
      </article>)}
      <p className="product-note">برای جلوگیری از بارگذاری سنگین، حداکثر ۱۰۰ سفارش و ۱۰۰ درخواست اخیر نمایش داده می‌شود.</p>
    </>}
  </section>;
}
