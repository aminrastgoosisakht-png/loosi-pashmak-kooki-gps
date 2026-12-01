"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      if (!response.ok) setError(data.error || "ورود انجام نشد.");
      else router.replace(data.redirectTo || "/admin");
    } catch { setError("ارتباط با سرور برقرار نشد."); }
    finally { setBusy(false); }
  }

  return <main className="login-wrap">
    <form className="login-card" onSubmit={submit}>
      <div className="login-logo">D</div>
      <span className="eyebrow">DENASIL CONTROL CENTER</span>
      <h1>ورود مدیر مرکزی</h1>
      <p>برای ورود به پنل مدیریت، اطلاعات حساب مدیر را وارد کنید.</p>
      <label>ایمیل مدیر</label>
      <input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@example.com"/>
      <label>رمز عبور</label>
      <input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="رمز عبور"/>
      {error && <div className="form-error">{error}</div>}
      <button disabled={busy}>{busy ? "در حال بررسی..." : "ورود به پنل"}</button>
      <small>دسترسی فقط برای مدیران مجاز سامانه</small>
    </form>
  </main>;
}
