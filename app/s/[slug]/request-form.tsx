"use client";
import { useState } from "react";

export default function PublicRequestForm({ slug, hasInquiry, hasBooking, privacyPolicyUrl }: { slug: string; hasInquiry: boolean; hasBooking: boolean; privacyPolicyUrl: string }) {
  const [type, setType] = useState<"INQUIRY" | "BOOKING">(hasBooking && !hasInquiry ? "BOOKING" : "INQUIRY");
  const [form, setForm] = useState({ customerName: "", customerPhone: "", customerEmail: "", subject: "", message: "", date: "", time: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    try {
      let requestedAt: string | undefined;
      if (type === "BOOKING") {
        if (!form.date || !form.time) { setError("تاریخ و ساعت موردنظر را انتخاب کنید."); return; }
        const localDate = new Date(form.date + "T" + form.time);
        if (Number.isNaN(localDate.getTime())) { setError("تاریخ و ساعت معتبر نیست."); return; }
        requestedAt = localDate.toISOString();
      }
      const response = await fetch("/api/public/" + encodeURIComponent(slug) + "/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, customerName: form.customerName, customerPhone: form.customerPhone, customerEmail: form.customerEmail, subject: form.subject, message: form.message, requestedAt, website: form.website, privacyAccepted })
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "ارسال درخواست انجام نشد."); return; }
      setSuccess(data.message || "درخواست شما ثبت شد.");
      setForm({ customerName: "", customerPhone: "", customerEmail: "", subject: "", message: "", date: "", time: "", website: "" });
      setPrivacyAccepted(false);
    } catch { setError("ارتباط با وب‌سایت برقرار نشد؛ دوباره تلاش کنید."); }
    finally { setBusy(false); }
  }

  return <section className="public-request" id="contact">
    <div><span className="eyebrow">CONTACT & APPOINTMENT</span><h2>{hasBooking && !hasInquiry ? "درخواست رزرو و نوبت" : "با ما در ارتباط باشید"}</h2><p>فرم زیر را تکمیل کنید. درخواست شما برای مجموعه ارسال می‌شود و نتیجه از طریق تماس اطلاع داده خواهد شد.</p></div>
    <form onSubmit={submit}>
      {hasBooking && hasInquiry && <><label>نوع درخواست</label><select value={type} onChange={e=>setType(e.target.value as "INQUIRY"|"BOOKING")}><option value="INQUIRY">درخواست اطلاعات یا مشاوره</option><option value="BOOKING">درخواست رزرو یا نوبت</option></select></>}
      <label>نام و نام خانوادگی</label><input required minLength={2} maxLength={100} value={form.customerName} onChange={e=>setForm(f=>({...f,customerName:e.target.value}))}/>
      <label>شماره تماس</label><input required type="tel" dir="ltr" maxLength={20} value={form.customerPhone} onChange={e=>setForm(f=>({...f,customerPhone:e.target.value}))}/>
      <label>ایمیل (اختیاری)</label><input type="email" maxLength={254} dir="ltr" value={form.customerEmail} onChange={e=>setForm(f=>({...f,customerEmail:e.target.value}))}/>
      {type === "BOOKING" && <div className="public-request-date"><div><label>تاریخ موردنظر</label><input required type="date" min={new Date().toLocaleDateString("en-CA")} value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/></div><div><label>ساعت موردنظر</label><input required type="time" value={form.time} onChange={e=>setForm(f=>({...f,time:e.target.value}))}/></div></div>}
      {type === "INQUIRY" && <><label>موضوع درخواست</label><input maxLength={120} value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value}))}/><label>متن درخواست</label><textarea required minLength={5} maxLength={2000} rows={4} value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))}/></>}
      {type === "BOOKING" && <><label>توضیحات تکمیلی (اختیاری)</label><textarea maxLength={2000} rows={3} value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))}/></>}
      <div className="request-honeypot" aria-hidden="true"><label>وب‌سایت</label><input tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>setForm(f=>({...f,website:e.target.value}))}/></div>
      <div className="privacy-notice"><p>اطلاعاتی که وارد می‌کنید (نام، تلفن، ایمیل و متن درخواست) برای پیگیری به کسب‌وکار ارسال و در حساب همان کسب‌وکار ذخیره می‌شود. از ارسال اطلاعات پزشکی، مالی یا هویتی غیرضروری خودداری کنید. <a href={privacyPolicyUrl} target="_blank" rel="noreferrer">سیاست حریم خصوصی این کسب‌وکار</a></p><label><input type="checkbox" required checked={privacyAccepted} onChange={e=>setPrivacyAccepted(e.target.checked)}/> اطلاعیه را مطالعه کردم و آگاه هستم که اطلاعاتم برای پیگیری درخواست به این کسب‌وکار ارسال می‌شود.</label></div>
      {error && <div className="form-error">{error}</div>}{success && <div className="success-message">{success}</div>}
      <button disabled={busy || !privacyAccepted}>{busy ? "در حال ارسال..." : type === "BOOKING" ? "ارسال درخواست رزرو" : "ارسال درخواست"}</button>
      {type === "BOOKING" && <small>این فرم درخواست رزرو ثبت می‌کند؛ نوبت پس از تماس و تأیید مجموعه قطعی می‌شود.</small>}
    </form>
  </section>;
}
