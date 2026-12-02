"use client";

import { useMemo, useState } from "react";

type Service = { name: string; category: string; duration: string; price: string; detail: string };
type Course = { name: string; mode: string; level: string; duration: string; price: string; detail: string };

const services: Service[] = [
  { name: "کاشت و طراحی", category: "کاشت", duration: "۱۲۰ تا ۱۵۰ دقیقه", price: "از ۹۰۰ هزار تومان", detail: "اجرای کاشت متناسب با فرم دست و سلیقه شما" },
  { name: "ترمیم کاشت", category: "کاشت", duration: "۷۵ تا ۹۰ دقیقه", price: "از ۵۵۰ هزار تومان", detail: "ترمیم اصولی و اصلاح فرم ناخن" },
  { name: "ژلیش طبیعی", category: "ژلیش", duration: "۶۰ دقیقه", price: "از ۴۵۰ هزار تومان", detail: "رنگ‌های متنوع با ظاهر مرتب و براق" },
  { name: "مانیکور تخصصی", category: "مراقبت", duration: "۴۵ تا ۶۰ دقیقه", price: "از ۳۵۰ هزار تومان", detail: "رسیدگی و پاکسازی حرفه‌ای ناخن و کوتیکول" },
  { name: "طراحی ویژه", category: "طراحی", duration: "بسته به طرح", price: "پس از مشاوره", detail: "طراحی ظریف، فانتزی و مناسبتی" },
  { name: "برداشت ایمن مواد", category: "مراقبت", duration: "۳۰ تا ۴۵ دقیقه", price: "از ۲۵۰ هزار تومان", detail: "برداشت با رعایت سلامت سطح ناخن" }
];

const courses: Course[] = [
  { name: "دوره جامع مقدماتی کاشت ناخن", mode: "حضوری", level: "مقدماتی", duration: "۴ جلسه", price: "شهریه با مشاوره", detail: "شناخت ابزار، آماده‌سازی، موادگذاری و فرم‌دهی" },
  { name: "تکنیک‌های پیشرفته و ترمیم", mode: "حضوری و آنلاین", level: "پیشرفته", duration: "۶ جلسه", price: "شهریه با مشاوره", detail: "اصلاح ساختار، سرعت کار و اجرای تمیز" },
  { name: "طراحی و دیزاین حرفه‌ای", mode: "ویدئویی", level: "همه سطوح", duration: "دسترسی آموزشی", price: "قیمت نمونه", detail: "تکنیک‌های طراحی مرحله‌به‌مرحله و تمرین" }
];

export default function TalaadisPreview() {
  const [active, setActive] = useState("home");
  const [category, setCategory] = useState("همه");
  const [bookingSent, setBookingSent] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [booking, setBooking] = useState({ name: "", phone: "", service: "کاشت و طراحی", date: "", time: "", note: "" });
  const [enquiry, setEnquiry] = useState({ name: "", phone: "", course: courses[0].name, mode: "حضوری", note: "" });
  const filteredServices = useMemo(() => category === "همه" ? services : services.filter(s => s.category === category), [category]);
  const go = (id: string) => { setActive(id); setMobileMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); };
  const submitBooking = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); setBookingSent(true); };
  const submitEnquiry = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); setEnquirySent(true); };

  return <main className="talaadis" dir="rtl">
    <div className="tal-preview-bar"><span>پیش‌نمایش تعاملی محصول اختصاصی</span><b>TALAADIS · نسخه نمایشی</b><span>اطلاعات و قیمت‌ها نمونه هستند</span></div>
    <header className="tal-header">
      <a className="tal-brand" href="#home" onClick={() => setActive("home")}><span className="tal-logo">T<span>✦</span></span><span><b>TALAADIS</b><small>BEAUTY STUDIO & ACADEMY</small></span></a>
      <button className="tal-menu-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="باز کردن منو">☰</button>
      <nav className={mobileMenu ? "tal-nav open" : "tal-nav"}>
        {[["home","خانه"],["services","خدمات ناخن"],["academy","آکادمی"],["gallery","نمونه‌کارها"],["contact","ارتباط با ما"]].map(([id,label]) => <button key={id} className={active === id ? "selected" : ""} onClick={() => go(id)}>{label}</button>)}
      </nav>
      <button className="tal-header-cta" onClick={() => go("booking")}>رزرو نوبت <span>↖</span></button>
    </header>

    <section className="tal-hero" id="home">
      <div className="tal-hero-copy">
        <span className="tal-kicker"><i/> زیبایی در جزئیات معنا پیدا می‌کند</span>
        <h1>هنر ناخن؛<br/><em>با امضای TALAADIS</em></h1>
        <p>تجربه خدمات تخصصی ناخن در کنار آموزش حرفه‌ای؛ از اولین قدم یادگیری تا خلق ظریف‌ترین طراحی‌ها.</p>
        <div className="tal-hero-actions"><button onClick={() => go("booking")}>رزرو خدمات <span>←</span></button><button className="outline" onClick={() => go("academy")}>مشاهده دوره‌های آموزشی</button></div>
        <div className="tal-hero-note"><span>✦</span> خدمات تخصصی <span>✦</span> آموزش کاربردی <span>✦</span> همراهی هنرجویان</div>
      </div>
      <div className="tal-hero-art" aria-label="تصویرسازی هنری ناخن">
        <div className="tal-art-ring ring-a"/><div className="tal-art-ring ring-b"/>
        <div className="tal-art-card"><span>THE ART OF NAILS</span><b>T</b><small>BEAUTY · SKILL · DETAIL</small></div>
        <div className="tal-art-stamp">TALAADIS<br/><small>NAIL STUDIO</small></div>
        <div className="tal-art-caption">زیبایی، با سلیقه تو</div>
      </div>
    </section>

    <section className="tal-intro-strip"><div><b>خدمات زیبایی</b><span>رزرو آسان و مشاهده نمونه‌کارها</span></div><i>✦</i><div><b>آموزش تخصصی</b><span>کلاس حضوری، آنلاین و ویدئویی</span></div><i>✦</i><div><b>مسیر رشد هنرجو</b><span>تمرین، بازخورد و پیشرفت</span></div></section>

    <section className="tal-section tal-services" id="services">
      <div className="tal-section-heading"><div><span className="tal-kicker">NAIL SERVICES</span><h2>خدمات تخصصی ناخن</h2><p>برای هر سلیقه، انتخابی ظریف و حرفه‌ای</p></div><button className="tal-text-link" onClick={() => go("booking")}>درخواست نوبت <span>←</span></button></div>
      <div className="tal-filter">{["همه","کاشت","ژلیش","طراحی","مراقبت"].map(x=><button key={x} className={category===x?"on":""} onClick={()=>setCategory(x)}>{x}</button>)}</div>
      <div className="tal-service-grid">{filteredServices.map((s,i)=><article className="tal-service-card" key={s.name}><div className={"tal-service-visual visual-"+(i%4)}><span>0{i+1}</span><b>✧</b><small>TALAADIS NAIL ART</small></div><div className="tal-service-info"><div><h3>{s.name}</h3><span>{s.duration}</span></div><p>{s.detail}</p><div className="tal-service-bottom"><b>{s.price}</b><button onClick={()=>{setBooking({...booking,service:s.name});go("booking");}}>رزرو <span>←</span></button></div></div></article>)}</div>
      <p className="tal-disclaimer">* قیمت‌ها و مدت‌زمان‌ها صرفاً نمونه نمایشی هستند و باید با اطلاعات واقعی آکادمی جایگزین شوند.</p>
    </section>

    <section className="tal-academy" id="academy">
      <div className="tal-academy-copy"><span className="tal-kicker">TALAADIS ACADEMY</span><h2>مهارتت را به<br/><em>هنر حرفه‌ای</em> تبدیل کن.</h2><p>از آموزش پایه تا تکنیک‌های پیشرفته؛ مسیر یادگیری متناسب با سطح و هدف تو طراحی می‌شود.</p><div className="tal-academy-points"><span>✓ دوره‌های حضوری و کارگاهی</span><span>✓ آموزش آنلاین و ویدئویی</span><span>✓ تمرین و بازخورد آموزشی</span></div><button onClick={()=>go("enrol")}>درخواست مشاوره و ثبت‌نام <span>←</span></button></div>
      <div className="tal-course-panel"><div className="tal-course-panel-head"><span>LEARNING PATH</span><b>مسیرهای آموزشی</b></div>{courses.map((c,i)=><article key={c.name}><span className="tal-course-number">0{i+1}</span><div><h3>{c.name}</h3><p>{c.detail}</p><small>{c.mode} · {c.level} · {c.duration}</small></div><b className="tal-course-arrow">↙</b></article>)}<button className="tal-course-more" onClick={()=>go("enrol")}>دریافت اطلاعات دوره‌ها ←</button></div>
    </section>

    <section className="tal-section tal-gallery" id="gallery"><div className="tal-section-heading"><div><span className="tal-kicker">SELECTED WORKS</span><h2>گوشه‌ای از دنیای طراحی</h2><p>گالری نمونه‌کارهای TALAADIS</p></div></div><div className="tal-gallery-grid"><div className="tal-gallery-tile tile-one"><span>01 / MINIMAL</span><b>سادگیِ چشم‌نواز</b></div><div className="tal-gallery-tile tile-two"><span>02 / CLASSIC</span><b>ظرافت کلاسیک</b></div><div className="tal-gallery-tile tile-three"><span>03 / ART</span><b>هنر در جزئیات</b></div><div className="tal-gallery-tile tile-four"><span>04 / MODERN</span><b>نگاه مدرن</b></div></div><p className="tal-disclaimer">تصاویر این پیش‌نمایش به‌صورت گرافیکی و جایگزین موقت گالری واقعی هستند.</p></section>

    <section className="tal-booking-section" id="booking"><div className="tal-form-copy"><span className="tal-kicker">BOOK YOUR APPOINTMENT</span><h2>برای زیبایی بعدی<br/>وقتت را رزرو کن.</h2><p>درخواست نوبت خود را ثبت کن تا زمان مناسب با تو هماهنگ شود.</p><div className="tal-form-aside"><b>رزرو آنلاین</b><span>ثبت درخواست در چند مرحله ساده</span><b>هماهنگی شخصی</b><span>تأیید نهایی زمان توسط مجموعه</span></div></div><form className="tal-form" onSubmit={submitBooking}><h3>درخواست رزرو خدمات</h3><label>نام و نام خانوادگی<input required value={booking.name} onChange={e=>setBooking({...booking,name:e.target.value})} placeholder="نام شما"/></label><label>شماره تماس<input required type="tel" value={booking.phone} onChange={e=>setBooking({...booking,phone:e.target.value})} placeholder="شماره موبایل"/></label><label>خدمت موردنظر<select value={booking.service} onChange={e=>setBooking({...booking,service:e.target.value})}>{services.map(s=><option key={s.name}>{s.name}</option>)}</select></label><div className="tal-form-row"><label>تاریخ پیشنهادی<input required type="date" value={booking.date} onChange={e=>setBooking({...booking,date:e.target.value})}/></label><label>ساعت پیشنهادی<input type="time" value={booking.time} onChange={e=>setBooking({...booking,time:e.target.value})}/></label></div><label>توضیحات (اختیاری)<textarea value={booking.note} onChange={e=>setBooking({...booking,note:e.target.value})} placeholder="اگر توضیحی دارید بنویسید"/></label><button type="submit">ثبت درخواست رزرو ←</button>{bookingSent&&<div className="tal-form-success">درخواست شما در این پیش‌نمایش ثبت نمایشی شد. برای ارسال واقعی باید به سامانه متصل شویم.</div>}<small>در این نسخه آزمایشی، اطلاعات به سرور ارسال نمی‌شود.</small></form></section>

    <section className="tal-enrol" id="enrol"><div><span className="tal-kicker">JOIN THE ACADEMY</span><h2>قدم بعدیِ حرفه‌ای شدن،<br/><em>از همین‌جا شروع می‌شود.</em></h2><p>برای دریافت سرفصل، زمان‌بندی و شرایط شرکت در دوره‌ها درخواستت را بفرست.</p></div><form className="tal-form tal-enrol-form" onSubmit={submitEnquiry}><h3>درخواست مشاوره آموزشی</h3><label>نام و نام خانوادگی<input required value={enquiry.name} onChange={e=>setEnquiry({...enquiry,name:e.target.value})} placeholder="نام شما"/></label><label>شماره تماس<input required type="tel" value={enquiry.phone} onChange={e=>setEnquiry({...enquiry,phone:e.target.value})} placeholder="شماره موبایل"/></label><label>دوره موردنظر<select value={enquiry.course} onChange={e=>setEnquiry({...enquiry,course:e.target.value})}>{courses.map(c=><option key={c.name}>{c.name}</option>)}</select></label><label>شیوه آموزش<select value={enquiry.mode} onChange={e=>setEnquiry({...enquiry,mode:e.target.value})}><option>حضوری</option><option>آنلاین</option><option>ویدئویی</option><option>هنوز مطمئن نیستم</option></select></label><button type="submit">ارسال درخواست مشاوره ←</button>{enquirySent&&<div className="tal-form-success">درخواست در حالت نمایشی ثبت شد؛ اتصال واقعی در مرحله بعد انجام می‌شود.</div>}<small>این فرم نمایشی است و اطلاعات جایی ذخیره یا ارسال نمی‌شود.</small></form></section>

    <footer className="tal-footer" id="contact"><div className="tal-footer-main"><a className="tal-brand" href="#home"><span className="tal-logo">T<span>✦</span></span><span><b>TALAADIS</b><small>BEAUTY STUDIO & ACADEMY</small></span></a><p>زیبایی، مهارت و خلاقیت؛ در یک تجربه یکپارچه.</p></div><div><b>دسترسی سریع</b><button onClick={()=>go("services")}>خدمات ناخن</button><button onClick={()=>go("academy")}>دوره‌های آموزشی</button><button onClick={()=>go("booking")}>رزرو نوبت</button><a href="/talaadis-preview/panel">پنل مدیریت (دمو)</a><a href="/talaadis-preview/student">پنل هنرجو (دمو)</a></div><div><b>ارتباط با ما</b><span>شماره تماس و شبکه‌های اجتماعی پس از دریافت اطلاعات مجموعه درج می‌شوند.</span><span>آدرس سالن: در انتظار اطلاعات صاحب کسب‌وکار</span></div><small className="tal-copyright">© TALAADIS — پیش‌نمایش طراحی اختصاصی</small></footer>
    <button className="tal-floating-book" onClick={()=>go("booking")}>رزرو نوبت <span>↖</span></button>
  </main>;
}
