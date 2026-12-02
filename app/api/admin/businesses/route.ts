import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/request-body";
import { randomBytes, createHash } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { getSiteTemplate } from "@/lib/site-templates";
import { getDefaultModules, industryOptions, type IndustryType } from "@/lib/industry-config";

async function requirePlatformAdmin() {
  const token=(await cookies()).get(SESSION_COOKIE)?.value;
  if(!token) return null;
  const session=await verifySession(token);
  if(!session.sub||!["SUPER_ADMIN","PLATFORM_SUPPORT"].includes(String(session.role))) return null;
  return String(session.sub);
}

export async function POST(request: Request) {
  try {
    const adminId=await requirePlatformAdmin();
    if(!adminId)return NextResponse.json({error:"دسترسی غیرمجاز است."},{status:401});
    const parsed=await readJsonBody(request,8*1024);
    if(!parsed.ok)return NextResponse.json({error:parsed.error},{status:parsed.status});
    const body=parsed.data;
    const name=String(body.name??"").trim();
    const templateId=String(body.templateId??"corporate");
    const allowed=industryOptions.map(item=>item.id);
    const industryType=String(body.industryType??"GENERAL") as IndustryType;
    if(name.length<2||name.length>120||!getSiteTemplate(templateId)||!allowed.includes(industryType))
      return NextResponse.json({error:"نام کسب‌وکار، نوع فعالیت یا قالب معتبر نیست."},{status:400});
    if(industryType==="CLINIC")return NextResponse.json({error:"امکانات کلینیک و داده‌های سلامت تا تکمیل ارزیابی حقوقی و امنیتی غیرفعال هستند."},{status:403});

    const category=industryOptions.find(item=>item.id===industryType)?.title??"عمومی";
    const base=name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g,"-").replace(/^-|-$/g,"").slice(0,35)||"business";
    const slug=base+"-"+randomBytes(3).toString("hex");
    const websiteSlug="site-"+slug+"-"+randomBytes(3).toString("hex");
    const invitationToken=randomBytes(32).toString("base64url");
    const tokenHash=createHash("sha256").update(invitationToken).digest("hex");
    const expiresAt=new Date(Date.now()+72*60*60*1000);

    const created=await prisma.$transaction(async tx=>{
      const business=await tx.business.create({data:{name,slug,category}});
      const website=await tx.website.create({data:{
        businessId:business.id,title:name,slug:websiteSlug,templateId,industryType,
        enabledModules:getDefaultModules(industryType),status:"DRAFT"
      }});
      await tx.businessInvitation.create({data:{
        businessId:business.id,tokenHash,expiresAt,createdBy:adminId
      }});
      return {businessId:business.id,websiteId:website.id,industryType,enabledModules:website.enabledModules};
    });
    const inviteUrl="/invite#"+invitationToken;
    return NextResponse.json({
      ok:true,...created,inviteUrl,expiresAt,
      message:"کسب‌وکار ساخته شد. پیوند یک‌بارمصرف را مستقیماً و امن به مالک کسب‌وکار بدهید. مالک خودش نام، ایمیل و رمز عبورش را ثبت می‌کند؛ این اطلاعات به پنل مدیریت مرکزی نمایش داده نمی‌شوند."
    },{status:201,headers:{"Cache-Control":"no-store"}});
  } catch(error) {
    if(error instanceof Error&&error.message.includes("SESSION_SECRET"))return NextResponse.json({error:"تنظیمات امنیتی سرور کامل نیست."},{status:500});
    return NextResponse.json({error:"ساخت کسب‌وکار انجام نشد. تنظیمات سامانه را بررسی کنید."},{status:500});
  }
}

export async function GET() {
  try {
    const adminId=await requirePlatformAdmin();
    if(!adminId)return NextResponse.json({error:"دسترسی غیرمجاز است."},{status:401});
    const businesses=await prisma.business.findMany({
      orderBy:{createdAt:"desc"},take:200,
      select:{
        id:true,name:true,slug:true,category:true,createdAt:true,
        websites:{select:{id:true,title:true,slug:true,status:true,templateId:true,enabledModules:true}},
        _count:{select:{products:true,orders:true,requests:true}}
      }
    });
    return NextResponse.json({businesses},{headers:{"Cache-Control":"no-store"}});
  } catch {
    return NextResponse.json({error:"دریافت اطلاعات عملیاتی کسب‌وکارها انجام نشد."},{status:500});
  }
}
