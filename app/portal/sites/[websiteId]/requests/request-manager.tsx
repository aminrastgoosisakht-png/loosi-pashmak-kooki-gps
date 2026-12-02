"use client";
import { useEffect, useState } from "react";

type CustomerRequest = {
  id: string; type: "INQUIRY" | "BOOKING"; status: string;
  customerName: string; customerPhone: string; customerEmail: string | null;
  subject: string | null; message: string | null; requestedAt: string | null; createdAt: string;
};
const statusLabels: Record<string,string> = { NEW:"جدید", CONTACTED:"پیگیری‌شده", CONFIRMED:"تأییدشده", COMPLETED:"انجام‌شده", CANCELLED:"لغوشده" };
export default function RequestManager({ websiteId }: { websiteId: string }) {
  const [items,setItems] = useState<CustomerRequest[]>([]);
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");
  async function refresh() {
    const response = await fetch("/api/portal/websites/"+websiteId+"/requests");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "دریافت درخواست‌ها انجام نشد.");
    setItems(data.requests);
  }
  useEffect(()=>{ void refresh().catch(e=>setError(e.message)); },[websiteId]);
  async function update(id:string,status:string) {
    setBusy(id); setError("");
    try {
      const response = await fetch("/api/portal/websites/"+websiteId+"/requests",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});
      const data = await response.json();
      if(!response.ok) throw new Error(data.error || "تغییر وضعیت انجام نشد.");
      await refresh();
    } catch(e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setBusy(""); }
  }
  return <section className="request-manager" dir="rtl">
    <div className="section-head"><h2>درخواست‌ها و رزروها</h2><button type="button" onClick={()=>void refresh()}>به‌روزرسانی</button></div>
    {error && <div className="form-error">{error}</div>}
    {!items.length ? <div className="admin-note"><p>هنوز درخواست یا رزروی ثبت نشده است.</p></div> : items.map(item=><article className="request-card" key={item.id}>
      <div className="request-card-head"><b>{item.type==="BOOKING"?"درخواست رزرو":"درخواست اطلاعات و مشاوره"}</b><span className={"request-status request-"+item.status.toLowerCase()}>{statusLabels[item.status]||item.status}</span></div>
      <h3>{item.customerName}</h3><p>تلفن: <a href={"tel:"+item.customerPhone} dir="ltr">{item.customerPhone}</a>{item.customerEmail&&<> — ایمیل: <a href={"mailto:"+item.customerEmail}>{item.customerEmail}</a></>}</p>
      {item.requestedAt&&<p><b>زمان درخواستی:</b> {new Date(item.requestedAt).toLocaleString("fa-IR")}</p>}
      {item.subject&&<p><b>موضوع:</b> {item.subject}</p>}{item.message&&<p className="request-message">{item.message}</p>}
      <small>ثبت‌شده: {new Date(item.createdAt).toLocaleString("fa-IR")}</small>
      {item.status!=="COMPLETED"&&item.status!=="CANCELLED"&&<div className="request-actions">
        {item.status==="NEW"&&<button disabled={busy===item.id} onClick={()=>void update(item.id,"CONTACTED")}>ثبت پیگیری</button>}
        {(item.status==="NEW"||item.status==="CONTACTED")&&item.type==="BOOKING"&&<button disabled={busy===item.id} onClick={()=>void update(item.id,"CONFIRMED")}>تأیید رزرو</button>}
        {item.status==="CONTACTED"&&item.type==="INQUIRY"&&<button disabled={busy===item.id} onClick={()=>void update(item.id,"COMPLETED")}>اتمام درخواست</button>}
        {item.status==="CONFIRMED"&&<button disabled={busy===item.id} onClick={()=>void update(item.id,"COMPLETED")}>ثبت انجام‌شدن</button>}
        <button className="request-cancel" disabled={busy===item.id} onClick={()=>void update(item.id,"CANCELLED")}>لغو</button>
      </div>}
    </article>)}
  </section>;
}
