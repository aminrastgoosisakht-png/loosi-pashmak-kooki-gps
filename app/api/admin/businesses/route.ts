import {NextResponse} from "next/server";
import bcrypt from "bcryptjs";
import {randomBytes} from "crypto";
import {cookies} from "next/headers";
import {prisma} from "@/lib/prisma";
import {SESSION_COOKIE,verifySession} from "@/lib/auth";
import { getSiteTemplate } from "@/lib/site-templates";

export async function POST(request:Request){
 try{
  const token=(await cookies()).get(SESSION_COOKIE)?.value;
  if(!token)return NextResponse.json({error:"دسترسی غیرمجاز است."},{status:401});
  const session=await verifySession(token);
  if(!session.sub||!["SUPER_ADMIN","PLATFORM_SUPPORT"].includes(String(session.role)))return NextResponse.json({error:"دسترسی غیرمجاز است."},{status:403});
  const body=await request.json();
  const name=String(body.name??"").trim(); const email=String(body.email??"").trim().toLowerCase();
  const category=String(body.category??"").trim(); const phone=String(body.phone??"").trim(); const templateId=String(body.templateId??"corporate");
  if(name.length<2||name.length>120||!/^\S+@\S+\.\S+$/.test(email)||!getSiteTemplate(templateId))return NextResponse.json({error:"نام کسب‌وکار و ایمیل معتبر مدیر را وارد کنید."},{status:400});
  if(await prisma.user.findUnique({where:{email}}))return NextResponse.json({error:"این ایمیل قبلاً در سامانه ثبت شده است."},{status:409});
  const base=name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g,"-").replace(/^-|-$/g,"").slice(0,35)||"business";
  let slug=base; let suffix=1;
  while(await prisma.business.findUnique({where:{slug}})){slug=base+"-"+suffix++;}
  const initialPassword=randomBytes(12).toString("base64url");
  const passwordHash=await bcrypt.hash(initialPassword,12);
  const created=await prisma.$transaction(async tx=>{
   const business=await tx.business.create({data:{name,slug,category:category||null,phone:phone||null}});
   const user=await tx.user.create({data:{email,name:"مدیر "+name,passwordHash,platformRole:"CUSTOMER"}});
   await tx.businessUser.create({data:{userId:user.id,businessId:business.id,role:"OWNER"}});
   await tx.website.create({data:{businessId:business.id,title:name,slug:"site-"+slug,templateId,status:"DRAFT"}});
   return {businessId:business.id,userId:user.id};
  });
  return NextResponse.json({ok:true,...created,loginEmail:email,initialPassword,message:"حساب مدیر مشتری ساخته شد. رمز اولیه فقط همین یک‌بار نمایش داده می‌شود؛ آن را امن به مشتری تحویل دهید."},{status:201});
 }catch(error){
  if(error instanceof Error&&error.message.includes("SESSION_SECRET"))return NextResponse.json({error:"تنظیمات امنیتی سرور کامل نیست."},{status:500});
  return NextResponse.json({error:"ساخت کسب‌وکار انجام نشد. اطلاعات و اتصال پایگاه داده را بررسی کنید."},{status:500});
 }
}
