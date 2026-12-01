"use client";

import { useState } from "react";

const cards = [
  { title: "مدیریت کسب‌وکارها", desc: "ایجاد و مدیریت حساب مستقل برای هر مشتری", icon: "▦", status: "در حال توسعه" },
  { title: "وب‌سایت‌ها", desc: "ساخت سایت با قالب‌های آماده و قابل شخصی‌سازی", icon: "◎", status: "در حال توسعه" },
  { title: "ماژول‌ها و امکانات", desc: "فروشگاه، رزرو، کاتالوگ صنعتی و خدمات", icon: "◇", status: "در نقشه راه" },
  { title: "هوش مصنوعی", desc: "دستیار اختصاصی و تولید محتوای هوشمند", icon: "✳", status: "در نقشه راه" }
];

export default function Home() {
  const [tab, setTab] = useState("پیشخوان");
  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">D</div><div><strong>DENASIL</strong><small>اکوسیستم هوشمند کسب‌وکارها</small></div></div>
      <div className="menu-label">مدیریت مرکزی</div>
      {["پیشخوان", "کسب‌وکارها", "وب‌سایت‌ها", "قالب‌ها", "ماژول‌ها", "مشتریان و کاربران", "مالی و اشتراک", "پشتیبانی", "گزارش‌ها", "تنظیمات"].map((item, i) =>
        <button key={item} className={tab === item ? "nav active" : "nav"} onClick={() => setTab(item)}><span>{["⌂","▦","◎","▤","◇","♙","◈","☏","▥","⚙"][i]}</span>{item}</button>
      )}
      <div className="sidebar-bottom"><span className="dot"/> هسته مدیریتی DENASIL <small>نسخه آغازین ۰.۱</small></div>
    </aside>
    <section className="content">
      <header className="topbar"><div><span className="muted">پنل مرکزی</span><b> / {tab}</b></div><div className="profile"><div className="avatar">م</div><div><b>مدیر سامانه</b><small>دسترسی آزمایشی</small></div></div></header>
      <div className="welcome"><div><span className="eyebrow">INTELLIGENT BUSINESS ECOSYSTEM</span><h1>به دنیای DENASIL خوش آمدید</h1><p>از یک پنل مرکزی، کسب‌وکارهای دیجیتال را ایجاد، مدیریت و هوشمند کنید.</p></div><div className="welcome-symbol">D<span>✦</span></div></div>
      <div className="section-head"><div><h2>نمای کلی سامانه</h2><p>وضعیت فعلی هسته پلتفرم</p></div><span className="badge">نسخه آزمایشی</span></div>
      <div className="stats">
        {[["۰","کسب‌وکار فعال","▦"],["۰","وب‌سایت ساخته‌شده","◎"],["۰","مشتری ثبت‌شده","♙"],["۰","ماژول فعال","◇"]].map(([n,t,ic])=><div className="stat" key={t}><span>{ic}</span><strong>{n}</strong><small>{t}</small></div>)}
      </div>
      <div className="section-head modules-head"><div><h2>بخش‌های اصلی پلتفرم</h2><p>قابلیت‌هایی که در مراحل بعدی فعال می‌شوند</p></div></div>
      <div className="grid">{cards.map(c=><article className="card" key={c.title}><div className="card-icon">{c.icon}</div><span className="card-status">{c.status}</span><h3>{c.title}</h3><p>{c.desc}</p><div className="card-foot">مشاهده جزئیات <span>←</span></div></article>)}</div>
      <footer>DENASIL © ۱۴۰۵ — هر کسب‌وکار، یک دنیای هوشمند.</footer>
    </section>
  </main>;
}