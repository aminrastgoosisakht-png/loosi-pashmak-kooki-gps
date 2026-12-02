import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/request-body";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { getSiteTemplate } from "@/lib/site-templates";
import { getDefaultModules, industryOptions, type IndustryType } from "@/lib/industry-config";

export async function POST(request: Request) {
  try {
    const token=(await cookies()).get(SESSION_COOKIE)?.value;
    if(!token)return NextResponse.json({error:"دسترسی غیرمجاز است."},{status:401});
    const session=await verifySession(token);
    if(!session.sub||!["SUPER_ADMIN","PLATFORM_SUPPORT"].includes(String(session.role)))return NextResponse.json({error:"دسترسی غیرمجاز است."},{status:403});
    const parsedBody = await readJsonBody(request, 16 * 1024);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.error }, { status: parsedBody.status });
    const body = parsedBody.data;
    const name=String(body.name??"").trim(); const email=String(body.email??"").trim().toLowerCase();
    const phone=String(body.phone??"").trim(); const templateId=String(body.templateId??"corporate");
    const allowed=industryOptions.map(item=>item.id);
    const industryType=String(body.industryType??"GENERAL") as IndustryType;
    if(name.length<2||name.length>120||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||phone.length>40||(phone&&!/^[+0-9۰-۹٠-٩()\-\s]{8,40}$/.test(phone))||!getSiteTemplate(templateId)||!allowed.includes(industryType))
      return NextResponse.json({error:"نام، ایمیل، نوع کسب‌وکار یا قالب انتخاب‌شده معتبر نیست."},{status:400});
    if(await prisma.user.findUnique({where:{email}}))return NextResponse.json({error:"این ایمیل قبلاً در سامانه ثبت شده است."},{status:409});
    const category=industryOptions.find(item=>item.id===industryType)?.title ?? "عمومی";
    const base=name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g,"-").replace(/^-|-$/g,"").slice(0,35)||"business";
    let slug=base; let suffix=1; while(await prisma.business.findUnique({where:{slug}})){slug=base+"-"+suffix++;}
    const websiteSlug = "site-" + slug + "-" + randomBytes(3).toString("hex");
    const initialPassword=randomBytes(12).toString("base64url"); const passwordHash=await bcrypt.hash(initialPassword,12);
    const created=await prisma.$transaction(async tx=>{
      const business=await tx.business.create({data:{name,slug,category,phone:phone||null}});
      const user=await tx.user.create({data:{email,name:"مدیر "+name,passwordHash,platformRole:"CUSTOMER"}});
      await tx.businessUser.create({data:{userId:user.id,businessId:business.id,role:"OWNER"}});
      const website=await tx.website.create({data:{businessId:business.id,title:name,slug:websiteSlug,templateId,industryType,enabledModules:getDefaultModules(industryType),status:"DRAFT"}});
      return {businessId:business.id,userId:user.id,websiteId:website.id,industryType,enabledModules:website.enabledModules};
    });
    return NextResponse.json({ok:true,...created,loginEmail:email,initialPassword,message:"حساب مدیر مشتری ساخته شد. رمز اولیه فقط همین یک‌بار نمایش داده می‌شود؛ آن را امن به مشتری تحویل دهید."},{status:201});
  } catch(error) {
    if(error instanceof Error&&error.message.includes("SESSION_SECRET"))return NextResponse.json({error:"تنظیمات امنیتی سرور کامل نیست."},{status:500});
    return NextResponse.json({error:"ساخت کسب‌وکار انجام نشد. اطلاعات و اتصال پایگاه داده را بررسی کنید."},{status:500});
  }
}

export async function GET() {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 401 });
    const session = await verifySession(token);
    if (!session.sub || !["SUPER_ADMIN", "PLATFORM_SUPPORT"].includes(String(session.role))) {
      return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
    }
    const businesses = await prisma.business.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true, name: true, slug: true, category: true, phone: true, createdAt: true,
        websites: { select: { id: true, title: true, slug: true, status: true, templateId: true, enabledModules: true } },
        users: { select: { role: true, user: { select: { name: true, email: true } } } },
        _count: { select: { products: true, orders: true, requests: true } }
      }
    });
    return NextResponse.json({ businesses });
  } catch {
    return NextResponse.json({ error: "دریافت فهرست کسب‌وکارها انجام نشد." }, { status: 500 });
  }
}
