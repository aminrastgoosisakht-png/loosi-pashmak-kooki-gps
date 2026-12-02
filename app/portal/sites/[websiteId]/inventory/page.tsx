import Link from "next/link";
import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {SESSION_COOKIE,verifySession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import InventoryManager from "./inventory-manager";
export const dynamic="force-dynamic";
export default async function InventoryPage({params}:{params:Promise<{websiteId:string}>}) {
 const token=(await cookies()).get(SESSION_COOKIE)?.value;if(!token)redirect("/portal/login");
 let userId="";try{const session=await verifySession(token);userId=String(session.sub||"");if(!userId||session.role!=="CUSTOMER")redirect("/portal/login");}catch{redirect("/portal/login");}
 const {websiteId}=await params;
 const website=await prisma.website.findFirst({where:{id:websiteId,business:{users:{some:{userId}}}},include:{business:true}});
 if(!website||!website.enabledModules.includes("PRODUCTS"))notFound();
 const member=await prisma.businessUser.findUnique({where:{userId_businessId:{userId,businessId:website.businessId}},select:{role:true}});
 if(!member||!["OWNER","ADMIN","STAFF"].includes(member.role))notFound();
 const products=await prisma.product.findMany({where:{businessId:website.businessId,isActive:true},orderBy:{name:"asc"},take:1000,select:{id:true,name:true,barcode:true,stock:true}});
 return <main className="admin-page"><header className="admin-header"><Link href="/portal" className="brand-mark">D</Link><div><b>DENASIL</b><small>گردش و کنترل انبار</small></div><Link href={"/portal/sites/"+websiteId+"/products"}>بازگشت به محصولات</Link></header><section className="admin-welcome"><span className="eyebrow">INVENTORY LEDGER</span><h1>مدیریت انبار {website.business.name}</h1><p>ورود و خروج کالا را ثبت کنید؛ موجودی و سوابق تغییرات در دفتر انبار نگهداری می‌شود.</p></section><InventoryManager websiteId={websiteId} products={products}/></main>;
}
