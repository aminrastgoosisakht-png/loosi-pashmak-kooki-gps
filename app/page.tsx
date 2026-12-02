import Link from "next/link";

const activeFeatures = [
  { icon: "◎", title: "ساخت وب‌سایت", text: "قالب‌های قابل شخصی‌سازی، معرفی کسب‌وکار و انتشار مستقل برای هر مشتری." },
  { icon: "▦", title: "مدیریت فروشگاه", text: "ثبت کالا، بارکدخوان دوربین، ورود گروهی فایل اکسل و کنترل موجودی." },
  { icon: "▤", title: "سفارش آنلاین", text: "سبد خرید، ثبت سفارش، پیگیری وضعیت و مدیریت موجودی کالا." },
  { icon: "◷", title: "درخواست و رزرو", text: "دریافت درخواست مشتری و نوبت پیشنهادی، پیگیری و تأیید توسط کسب‌وکار." }
];
const industries = ["فروشگاه و خرده‌فروشی","خدمات و مشاوره","رستوران و کافه","کلینیک و مطب","هتل و اقامتگاه","صنعت و تولید","پیمانکاری","املاک","آموزشگاه","تعمیرگاه"];

export default function Home() {
  return <main className="landing" dir="rtl">
    <header className="landing-header">
      <Link href="/" className="landing-brand"><span className="brand-mark">D</span><span><b>DENASIL</b><small>اکوسیستم هوشمند کسب‌وکارها</small></span></Link>
      <nav><a href="#features">امکانات</a><a href="#industries">صنوف</a><a href="#how">نحوه کار</a></nav>
      <div className="landing-actions"><Link href="/portal/login" className="landing-login">ورود مشتریان</Link><Link href="/login" className="landing-admin">ورود مدیر سامانه</Link></div>
    </header>
    <section className="landing-hero">
      <div className="landing-hero-copy"><span className="eyebrow">YOUR BUSINESS. ONE SMART WORLD.</span><h1>هر کسب‌وکار،<br/><em>یک دنیای هوشمند.</em></h1><p>وب‌سایت، فروشگاه، سفارش‌ها و ارتباط با مشتریانتان را در یک پنل ساده مدیریت کنید. بدون نیاز به دانش برنامه‌نویسی.</p><div className="landing-hero-buttons"><Link href="/portal/login">ورود به پنل کسب‌وکارها ←</Link><a href="#features">آشنایی با امکانات</a></div><div className="landing-trust"><span>●</span> طراحی فارسی و راست‌چین <span>●</span> پنل مستقل هر کسب‌وکار <span>●</span> توسعه مرحله‌ای</div></div>
      <div className="landing-visual" aria-hidden="true"><div className="visual-orbit orbit-one"></div><div className="visual-orbit orbit-two"></div><div className="visual-core">D<span>✦</span></div><div className="visual-card visual-card-one"><b>فروشگاه آنلاین</b><small>مدیریت کالا و سفارش</small><span>✓</span></div><div className="visual-card visual-card-two"><b>وب‌سایت اختصاصی</b><small>قالب و محتوای مستقل</small><span>◎</span></div><div className="visual-card visual-card-three"><b>رزرو و درخواست</b><small>ارتباط مستقیم با مشتری</small><span>◷</span></div></div>
    </section>
    <section className="landing-section" id="features"><div className="landing-section-title"><span className="eyebrow">CORE FEATURES</span><h2>ابزارهای اصلی کسب‌وکار، یک‌جا</h2><p>قابلیت‌های عملیاتی نسخه فعلی DENASIL</p></div><div className="landing-feature-grid">{activeFeatures.map(item=><article key={item.title}><span>{item.icon}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></section>
    <section className="landing-industries" id="industries"><div><span className="eyebrow">BUILT FOR MANY INDUSTRIES</span><h2>برای صنف‌های مختلف ساخته شده</h2><p>هر کسب‌وکار با ماژول‌ها و تنظیمات متناسب با نوع فعالیت خودش شروع می‌کند.</p></div><div className="industry-pills">{industries.map(item=><span key={item}>{item}</span>)}</div></section>
    <section className="landing-how" id="how"><div className="landing-section-title"><span className="eyebrow">HOW IT WORKS</span><h2>شروع کار در سه مرحله</h2></div><div className="landing-steps"><article><b>۱</b><h3>ثبت کسب‌وکار</h3><p>مدیر سامانه حساب و وب‌سایت اولیه مشتری را ایجاد می‌کند.</p></article><article><b>۲</b><h3>تکمیل و تنظیم</h3><p>مشتری اطلاعات، محصولات و امکانات وب‌سایتش را مدیریت می‌کند.</p></article><article><b>۳</b><h3>انتشار و ارتباط</h3><p>وب‌سایت منتشر می‌شود و مشتریان می‌توانند سفارش یا درخواست بفرستند.</p></article></div></section>
    <section className="landing-cta"><div><h2>کسب‌وکارت را وارد دنیای دیجیتال کن.</h2><p>با پنل اختصاصی DENASIL مدیریت آنلاین را شروع کن.</p></div><Link href="/portal/login">ورود به پنل مشتریان ←</Link></section>
    <footer className="landing-footer"><Link href="/" className="landing-brand"><span className="brand-mark">D</span><span><b>DENASIL</b><small>هر کسب‌وکار، یک دنیای هوشمند.</small></span></Link><small>© ۱۴۰۵ DENASIL — تمامی حقوق محفوظ است.</small></footer>
  </main>;
}
