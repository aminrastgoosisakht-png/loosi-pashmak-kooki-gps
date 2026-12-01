import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

async function access(websiteId:string){
 const token=(await cookies()).get(SESSION_COOKIE)?.value;
 if(!token)return {error:"ابتدا وارد حساب شوید.",status:401 as const};
 const session=await verifySession(token);const userId=String(session.sub||"");
 if(!userId||session.role!=="CUSTOMER")return {error:"دسترسی مجاز نیست.",status:403 as const};
 const membership=await prisma.businessUser.findFirst({where:{userId,business:{websites:{some:{id:websiteId}}}},select:{businessId:true,role:true}});
 if(!membership||!["OWNER","ADMIN","STAFF"].includes(membership.role))return {error:"به سفارش‌های این فروشگاه دسترسی ندارید.",status:403 as const};
 return {businessId:membership.businessId,role:membership.role};
}
export async function GET(_request:Request,context:{params:Promise<{websiteId:string}>}){
 try{const {websiteId}=await context.params;const result=await access(websiteId);if("error"in result)return NextResponse.json({error:result.error},{status:result.status});
 const orders=await prisma.storeOrder.findMany({where:{businessId:result.businessId,websiteId},include:{items:true},orderBy:{createdAt:"desc"},take:200});
 return NextResponse.json({orders});
 }catch{return NextResponse.json({error:"دریافت سفارش‌ها انجام نشد."},{status:500});}
}
export async function PATCH(request:Request,context:{params:Promise<{websiteId:string}>}){
 try{const {websiteId}=await context.params;const result=await access(websiteId);if("error"in result)return NextResponse.json({error:result.error},{status:result.status});
 const body=await request.json();const id=String(body.id||"");const requestedStatus=String(body.status||"");
 if(!id||!["CONFIRMED","PREPARING","DELIVERED","CANCELLED"].includes(requestedStatus))return NextResponse.json({error:"وضعیت سفارش معتبر نیست."},{status:400});
 const status=requestedStatus as OrderStatus;
 const updated=await prisma.$transaction(async tx=>{
  const order=await tx.storeOrder.findFirst({where:{id,websiteId,businessId:result.businessId},include:{items:true}});
  if(!order)throw new Error("NOT_FOUND");
  if(order.status==="CANCELLED"||order.status==="DELIVERED")throw new Error("FINAL_STATUS");
  if(status==="CANCELLED"){
   for(const item of order.items){if(item.productId)await tx.product.updateMany({where:{id:item.productId,businessId:result.businessId},data:{stock:{increment:item.quantity}}});}
  }
  return tx.storeOrder.update({where:{id},data:{status}});
 });
 return NextResponse.json({ok:true,order:updated});
 }catch(error){const message=error instanceof Error?error.message:"";if(message==="NOT_FOUND")return NextResponse.json({error:"سفارش پیدا نشد."},{status:404});if(message==="FINAL_STATUS")return NextResponse.json({error:"سفارش تحویل‌شده یا لغوشده قابل تغییر نیست."},{status:409});return NextResponse.json({error:"تغییر وضعیت سفارش انجام نشد."},{status:500});}
}
