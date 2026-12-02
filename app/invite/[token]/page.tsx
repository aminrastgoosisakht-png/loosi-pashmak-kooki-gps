"use client";
import {FormEvent,useEffect,useState} from "react";
import {useRouter} from "next/navigation";
export default function AcceptInvitation({params}:{params:Promise<{token:string}>}) {
 const [token,setToken]=useState("");
 const [name,setName]=useState("");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [confirmed,setConfirmed]=useState(false);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const router=useRouter();
 useEffect(()=>{let active=true;void params.then(p=>{if(active)setToken(p.token);});return()=>{active=false;};},[params]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setError("");setBusy(true);
  try{
   const r=await fetch("/api/invitations/accept",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,name,email,password,policyAccepted:confirmed})});
   const d=await r.json();if(!r.ok){setError(d.error||"ساخت حساب انجام نشد.");return;}
   router.replace(d.redirectTo||"/portal");
  }catch{setError("ارتباط با سرور برقرار نشد.");}finally{setBusy(false);}
 }
 return <main className="login-wrap"><form className="login-card" onSubmit={submit}>
  <div className="login-logo">D</div><span className="eyebrow">DENASIL BUSINESS OWNER</span>
  <h1>ساخت حساب مالک کسب‌وکار</h1>
  <p>اطلاعات حساب را خودتان وارد کنید. مدیر مرکزی این ایمیل و رمز عبور را دریافت یا مشاهده نمی‌کند.</p>
  <label>نام و نام خانوادگی</label><input required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/>
  <label>ایمیل حساب</label><input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/>
  <label>رمز عبور شخصی (حداقل ۱۲ نویسه)</label><input required type="password" minLength={12} maxLength={200} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/>
  <label className="privacy-ack"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> سیاست حریم خصوصی و شرایط استفاده را مطالعه کرده و می‌پذیرم. <a href="/privacy" target="_blank" rel="noreferrer">سیاست حریم خصوصی</a> · <a href="/terms" target="_blank" rel="noreferrer">شرایط استفاده</a></label>
  {error&&<div className="form-error">{error}</div>}
  <button disabled={busy||!confirmed}>{busy?"در حال ساخت حساب...":"ساخت حساب و ورود"}</button>
  <small>پیوند دعوت یک‌بارمصرف است و پس از استفاده یا پایان مهلت، اعتبار ندارد.</small>
 </form></main>;
}
