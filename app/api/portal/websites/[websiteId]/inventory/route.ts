import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/request-body";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

async function authorize(websiteId: string) {
  const token=(await cookies()).get(SESSION_COOKIE)?.value;
  if(!token) return {error:"ابتدا وارد حساب شوید.",status:401 as const};
  const session=await verifySession(token);
  const userId=String(session.sub||"");
  if(!userId||session.role!=="CUSTOMER") return {error:"دسترسی مجاز نیست.",status:403 as const};
  const member=await prisma.businessUser.findFirst({
    where:{userId,business:{websites:{some:{id:websiteId}}}},
    select:{businessId:true,role:true,business:{select:{websites:{where:{id:websiteId},select:{enabledModules:true}}}}}
  });
  if(!member||!["OWNER","ADMIN","STAFF"].includes(member.role)) return {error:"به انبار این وب‌سایت دسترسی ندارید.",status:403 as const};
  if(!member.business.websites[0]?.enabledModules.includes("PRODUCTS")) return {error:"ماژول محصولات فعال نیست.",status:403 as const};
  return {businessId:member.businessId,role:member.role};
}

export async function GET(request:Request,context:{params:Promise<{websiteId:string}>}) {
  try {
    const {websiteId}=await context.params;
    const access=await authorize(websiteId);
    if("error" in access) return NextResponse.json({error:access.error},{status:access.status});
    const url=new URL(request.url);
    const productId=url.searchParams.get("productId")||undefined;
    const movements=await prisma.inventoryMovement.findMany({
      where:{businessId:access.businessId,...(productId?{productId}:{})},
      orderBy:{createdAt:"desc"},take:200
    });
    const [total,units,low]=await Promise.all([
      prisma.product.count({where:{businessId:access.businessId}}),
      prisma.product.aggregate({where:{businessId:access.businessId},_sum:{stock:true}}),
      prisma.product.findMany({where:{businessId:access.businessId},select:{stock:true,lowStockThreshold:true},take:10000})
    ]);
    return NextResponse.json({movements,stats:{products:total,units:units._sum.stock||0,lowStock:low.filter(p=>p.stock<=p.lowStockThreshold).length}});
  } catch { return NextResponse.json({error:"دریافت گردش انبار انجام نشد."},{status:500}); }
}

export async function POST(request:Request,context:{params:Promise<{websiteId:string}>}) {
  try {
    const {websiteId}=await context.params;
    const access=await authorize(websiteId);
    if("error" in access) return NextResponse.json({error:access.error},{status:access.status});
    if(!["OWNER","ADMIN"].includes(access.role)) return NextResponse.json({error:"فقط مالک یا مدیر می‌تواند موجودی را اصلاح کند."},{status:403});
    const parsed=await readJsonBody(request,8*1024);
    if(!parsed.ok) return NextResponse.json({error:parsed.error},{status:parsed.status});
    const body=parsed.data;
    const productId=String(body.productId||"");
    const direction=String(body.direction||"");
    const quantity=Number(body.quantity);
    const note=String(body.note||"").trim();
    if(!productId||!["IN","OUT"].includes(direction)||!Number.isSafeInteger(quantity)||quantity<1||quantity>10000000||note.length>300)
      return NextResponse.json({error:"کالا، نوع عملیات و تعداد را درست وارد کنید."},{status:400});
    const result=await prisma.$transaction(async tx=>{
      const product=await tx.product.findFirst({where:{id:productId,businessId:access.businessId}});
      if(!product) throw new Error("NOT_FOUND");
      if(direction==="OUT"&&product.stock<quantity) throw new Error("INSUFFICIENT");
      const changed=await tx.product.updateMany({
        where:{id:productId,businessId:access.businessId,...(direction==="OUT"?{stock:{gte:quantity}}:{})},
        data:{stock:direction==="IN"?{increment:quantity}:{decrement:quantity}}
      });
      if(changed.count!==1) throw new Error("CONCURRENT");
      const balance=direction==="IN"?product.stock+quantity:product.stock-quantity;
      const movement=await tx.inventoryMovement.create({data:{
        businessId:access.businessId,productId,productName:product.name,
        type:direction==="IN"?"ADJUSTMENT_IN":"ADJUSTMENT_OUT",
        quantity,balanceAfter:balance,note:note||null,createdBy:String((await verifySession((await cookies()).get(SESSION_COOKIE)!.value)).sub||"")
      }});
      return {movement,stock:balance};
    });
    return NextResponse.json({ok:true,...result});
  } catch(error) {
    const message=error instanceof Error?error.message:"";
    if(message==="NOT_FOUND") return NextResponse.json({error:"کالا پیدا نشد."},{status:404});
    if(message==="INSUFFICIENT") return NextResponse.json({error:"موجودی برای خروج این تعداد کافی نیست."},{status:409});
    if(message==="CONCURRENT") return NextResponse.json({error:"موجودی هم‌زمان تغییر کرده؛ دوباره تلاش کنید."},{status:409});
    return NextResponse.json({error:"ثبت گردش انبار انجام نشد."},{status:500});
  }
}
