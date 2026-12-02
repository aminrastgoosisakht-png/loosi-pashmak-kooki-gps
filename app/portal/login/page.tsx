"use client";
import {FormEvent,useState} from "react";
import {useRouter} from "next/navigation";

export default function PortalLogin(){
 const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const router=useRouter();
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/portal/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});const d=await r.json();if(!r.ok)setError(d.error||"ورود انجام نشد.");else router.replace(d.redirectTo||"/portal");}catch{setError("ارتباط با سرور برقرار نشد.");}finally{setBusy(false);}}
 return <main className="login-wrap"><form className="login-card" onSubmit={submit}><div className="login-logo">D</div><span className="eyebrow">DENASIL CUSTOMER PORTAL</span><h1>ورود به پنل کسب‌وکار</h1><p>برای مدیریت وب‌سایت و امکانات کسب‌وکارتان وارد شوید.</p><label>ایمیل</label><input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="ایمیل حساب شما"/><label>رمز عبور</label><input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="رمز عبور"/>{error&&<div className="form-error">{error}</div>}<button disabled={busy}>{busy?"در حال بررسی...":"ورود به پنل مشتری"}</button><small>حساب مالک توسط خود او و از طریق پیوند دعوت یک‌بارمصرف ساخته می‌شود. <a href="/privacy">سیاست حریم خصوصی</a></small></form></main>;
}
