import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {SESSION_COOKIE,verifySession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";

export const dynamic="force-dynamic";

export default async function PortalPage(){
 const token=(await cookies()).get(SESSION_COOKIE)?.value;
 if(!token) redirect("/portal/login");
 let userId="";
 try{const session=await verifySession(token);userId=String(session.sub||"");if(!userId||session.role!=="CUSTOMER")redirect("/portal/login");}catch{redirect("/portal/login");}
 const memberships=await prisma.businessUser.findMany({where:{userId},include:{business:{include:{websites:true}}},orderBy:{createdAt:"asc"}});
 if(!memberships.length) redirect("/portal/login");
 return <main className="admin-page"><header className="admin-header"><div className="brand-mark">D</div><div><b>DENASIL</b><small>پنل اختصاصی کسب‌وکار</small></div><div className="portal-header-actions"><a href="/portal/password">تغییر رمز عبور</a><form action="/api/auth/logout" method="post"><button>خروج از حساب</button></form></div></header><section className="admin-welcome"><span className="eyebrow">CUSTOMER WORKSPACE</span><h1>سلام، {memberships[0].business.name}</h1><p>مدیریت فضای دیجیتال کسب‌وکار شما</p></section><section className="admin-stats"><article><strong>{memberships.length}</strong><span>کسب‌وکارهای متصل</span></article><article><strong>{memberships.reduce((n,m)=>n+m.business.websites.length,0)}</strong><span>وب‌سایت‌های ثبت‌شده</span></article><article><strong>{memberships[0].role==="OWNER"?"مالک":memberships[0].role==="ADMIN"?"مدیر":memberships[0].role==="EDITOR"?"ویرایشگر":"کارمند"}</strong><span>سطح دسترسی شما</span></article></section><section className="admin-note"><h2>فضای کاری شما</h2><p>حساب شما به کسب‌وکار ثبت‌شده متصل است. از بخش وب‌سایت‌ها می‌توانید قالب، عنوان و محتوای اصلی سایت را ویرایش و پس از ذخیره منتشر کنید.</p></section>{memberships.map(m=><section className="admin-note" key={m.id}><h2>{m.business.name}</h2><p>شناسه داخلی: {m.business.id} · نقش: {m.role} · وب‌سایت‌ها: {m.business.websites.length}</p>{m.business.websites.map(site=><div className="portal-site-row" key={site.id}><p><b>{site.title}</b> · {site.status==="PUBLISHED"?"منتشرشده":"پیش‌نویس"}</p><div className="portal-actions">{["OWNER","ADMIN","EDITOR"].includes(m.role)&&<a href={"/portal/sites/"+site.id} className="portal-action">ویرایش وب‌سایت ←</a>}{site.enabledModules.includes("PRODUCTS")&&<a href={"/portal/sites/"+site.id+"/products"} className="portal-action">مدیریت محصولات</a>}{site.enabledModules.includes("ORDERS")&&<a href={"/portal/sites/"+site.id+"/orders"} className="portal-action">مدیریت سفارش‌ها</a>}{["OWNER","ADMIN","STAFF"].includes(m.role)&&(site.enabledModules.includes("INQUIRIES")||site.enabledModules.includes("BOOKINGS"))&&<a href={"/portal/sites/"+site.id+"/requests"} className="portal-action">درخواست‌ها و رزروها</a>}</div></div>)}</section>)}</main>;
}
