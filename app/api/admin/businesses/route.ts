import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/request-body";
import { randomBytes, createHash } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { buildStarterWebsiteContent, validateBusinessFactoryInput } from "@/lib/business-factory";
import { getDefaultModules } from "@/lib/industry-config";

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
    const setup=validateBusinessFactoryInput({
      name:body.name,
      industryType:body.industryType??"GENERAL",
      templateId:body.templateId,
      description:body.description,
      phone:body.phone,
      address:body.address,
      offerings:body.offerings,
      courses:body.courses,
    });
    if(!setup.ok)return NextResponse.json({error:setup.error},{status:setup.error.includes("کلینیک")?403:400});
    const {name,industryType,templateId}=setup;
    const category=setup.preset.industryTitle;
    const base=name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g,"-").replace(/^-|-$/g,"").slice(0,35)||"business";
    const slug=base+"-"+randomBytes(3).toString("hex");
    const websiteSlug="site-"+slug+"-"+randomBytes(3).toString("hex");
    const invitationToken=randomBytes(32).toString("base64url");
    const tokenHash=createHash("sha256").update(invitationToken).digest("hex");
    const expiresAt=new Date(Date.now()+72*60*60*1000);
    const previewToken=randomBytes(32).toString("base64url");
    const previewTokenHash=createHash("sha256").update(previewToken).digest("hex");
    const previewExpiresAt=new Date(Date.now()+14*24*60*60*1000);

    const created=await prisma.$transaction(async tx=>{
      const business=await tx.business.create({data:{name,slug,category,phone:setup.phone||null,description:setup.description||null}});
      const website=await tx.website.create({data:{
        businessId:business.id,title:name,slug:websiteSlug,templateId,industryType,
        enabledModules:getDefaultModules(industryType),content:buildStarterWebsiteContent(name,{description:setup.description,phone:setup.phone,address:setup.address,offerings:setup.offerings,courses:setup.courses}),previewTokenHash,previewExpiresAt,status:"DRAFT"
      }});
      await tx.businessInvitation.create({data:{
        businessId:business.id,tokenHash,expiresAt,createdBy:adminId
      }});
      return {businessId:business.id,websiteId:website.id,industryType,enabledModules:website.enabledModules,websiteSlug:website.slug,templateId:website.templateId};
    });
    const inviteUrl="/invite#"+invitationToken;
    const previewUrl="/preview/"+created.websiteSlug+"?token="+previewToken;
    return NextResponse.json({
      ok:true,...created,inviteUrl,expiresAt,previewUrl,previewExpiresAt,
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
