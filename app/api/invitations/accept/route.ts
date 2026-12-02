import {NextResponse} from "next/server";
import {createHash} from "crypto";
import bcrypt from "bcryptjs";
import {prisma} from "@/lib/prisma";
import {readJsonBody} from "@/lib/request-body";
import {createSession,SESSION_COOKIE} from "@/lib/auth";

export async function POST(request:Request) {
 try {
  const parsed=await readJsonBody(request,8*1024);
  if(!parsed.ok)return NextResponse.json({error:parsed.error},{status:parsed.status});
  const body=parsed.data;
  const token=String(body.token||"");
  const name=String(body.name||"").trim();
  const email=String(body.email||"").trim().toLowerCase();
  const password=String(body.password||"");\n  const policyAccepted=body.policyAccepted===true;
  if(!/^[A-Za-z0-9_-]{40,50}$/.test(token)||name.length<2||name.length>80||
     email.length>254||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||
     password.length<12||password.length>200||!policyAccepted) {
    return NextResponse.json({error:"نام، ایمیل یا رمز عبور معتبر نیست. رمز باید دست‌کم ۱۲ نویسه داشته باشد."},{status:400});
  }
  const tokenHash=createHash("sha256").update(token).digest("hex");
  const passwordHash=await bcrypt.hash(password,12);
  const user=await prisma.$transaction(async tx=>{
    const invitation=await tx.businessInvitation.findUnique({where:{tokenHash}});
    if(!invitation||invitation.acceptedAt||invitation.expiresAt<=new Date())throw new Error("INVITATION_INVALID");
    if(await tx.user.findUnique({where:{email},select:{id:true}}))throw new Error("EMAIL_EXISTS");
    const claimed=await tx.businessInvitation.updateMany({
      where:{id:invitation.id,acceptedAt:null,expiresAt:{gt:new Date()}},
      data:{acceptedAt:new Date()}
    });
    if(claimed.count!==1)throw new Error("INVITATION_INVALID");
    const acceptedAt=new Date();\n    const created=await tx.user.create({data:{email,name,passwordHash,platformRole:"CUSTOMER",privacyNoticeVersion:"2026-12-02-v1",privacyNoticeAcceptedAt:acceptedAt,termsVersion:"2026-12-02-v1",termsAcceptedAt:acceptedAt}});
    await tx.businessUser.create({data:{userId:created.id,businessId:invitation.businessId,role:"OWNER"}});
    return created;
  });
  const session=await createSession(user);
  const response=NextResponse.json({ok:true,redirectTo:"/portal",message:"حساب شما ساخته شد."},{headers:{"Cache-Control":"no-store"}});
  response.cookies.set(SESSION_COOKIE,session,{
   httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*8
  });
  return response;
 } catch(error) {
  if(error instanceof Error&&error.message==="INVITATION_INVALID")
   return NextResponse.json({error:"پیوند دعوت نامعتبر، منقضی یا قبلاً استفاده شده است."},{status:410});
  if(error instanceof Error&&error.message==="EMAIL_EXISTS")
   return NextResponse.json({error:"با این ایمیل قبلاً حسابی ساخته شده است. از صفحه ورود استفاده کنید."},{status:409});
  return NextResponse.json({error:"ساخت حساب انجام نشد. دوباره تلاش کنید."},{status:500});
 }
}
