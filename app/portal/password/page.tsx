"use client";
import { FormEvent, useState } from "react";
export default function ChangePasswordPage() {
  const [currentPassword,setCurrentPassword]=useState("");
  const [newPassword,setNewPassword]=useState("");
  const [confirmPassword,setConfirmPassword]=useState("");
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setMessage("");
    if(newPassword!==confirmPassword){setError("تکرار رمز جدید با رمز واردشده یکسان نیست.");return;}
    setBusy(true);
    try {
      const response=await fetch("/api/portal/password",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({currentPassword,newPassword})});
      const data=await response.json();
      if(!response.ok)setError(data.error||"تغییر رمز انجام نشد.");
      else {setMessage(data.message);setCurrentPassword("");setNewPassword("");setConfirmPassword("");}
    } catch {setError("ارتباط با سرور برقرار نشد.");}
    finally {setBusy(false);}
  }
  return <main className="admin-page">
    <header className="admin-header"><a href="/portal" className="brand-mark">D</a><div><b>DENASIL</b><small>امنیت حساب کاربری</small></div><a href="/portal">بازگشت به پنل</a></header>
    <section className="admin-welcome"><span className="eyebrow">ACCOUNT SECURITY</span><h1>تغییر رمز عبور</h1><p>برای امنیت حساب، از رمز عبور منحصربه‌فرد با حداقل ۱۰ نویسه استفاده کنید.</p></section>
    <form className="business-form password-form" onSubmit={submit}>
      <label>رمز عبور فعلی</label><input required type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/>
      <label>رمز عبور جدید</label><input required type="password" minLength={10} maxLength={200} autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/>
      <label>تکرار رمز عبور جدید</label><input required type="password" minLength={10} maxLength={200} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/>
      {error&&<div className="form-error">{error}</div>}{message&&<div className="success-message">{message}</div>}
      <button disabled={busy}>{busy?"در حال ذخیره...":"تغییر رمز عبور"}</button>
    </form>
  </main>;
}
