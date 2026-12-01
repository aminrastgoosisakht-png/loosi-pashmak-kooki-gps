import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (!email || !password) return NextResponse.json({error:"ایمیل و رمز عبور را وارد کنید."},{status:400});
    const user = await prisma.user.findUnique({where:{email},include:{memberships:{include:{business:true}}}});
    if (!user || user.platformRole !== "CUSTOMER" || !user.memberships.length ||
        !(await bcrypt.compare(password,user.passwordHash))) {
      return NextResponse.json({error:"اطلاعات ورود صحیح نیست یا حساب کسب‌وکار فعال نیست."},{status:401});
    }
    const token = await createSession(user);
    const response = NextResponse.json({ok:true,redirectTo:"/portal"});
    response.cookies.set(SESSION_COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*8});
    return response;
  } catch {
    return NextResponse.json({error:"خطا در ورود. تنظیمات سامانه را بررسی کنید."},{status:500});
  }
}
