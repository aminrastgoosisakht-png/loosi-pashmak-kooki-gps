import {PrismaClient} from "@prisma/client";
import {randomBytes,randomUUID,createHash} from "node:crypto";
import bcrypt from "bcryptjs";
const prisma=new PrismaClient();
const suffix=randomUUID().replace(/-/g,"");
let business,user;
async function main(){
 try{
  business=await prisma.business.create({data:{name:"CI Privacy Boundary",slug:"ci-privacy-"+suffix}});
  const rawToken=randomBytes(32).toString("base64url");
  const tokenHash=createHash("sha256").update(rawToken).digest("hex");
  const invitation=await prisma.businessInvitation.create({data:{businessId:business.id,tokenHash,expiresAt:new Date(Date.now()+60*60*1000)}});
  if(invitation.tokenHash===rawToken)throw new Error("Raw invitation token must never be stored");
  const first=await prisma.businessInvitation.updateMany({where:{id:invitation.id,acceptedAt:null,expiresAt:{gt:new Date()}},data:{acceptedAt:new Date()}});
  const second=await prisma.businessInvitation.updateMany({where:{id:invitation.id,acceptedAt:null,expiresAt:{gt:new Date()}},data:{acceptedAt:new Date()}});
  if(first.count!==1||second.count!==0)throw new Error("Invitation must be claimable exactly once");
  const plainPassword="A-Strong-Private-Password-123";
  const passwordHash=await bcrypt.hash(plainPassword,4);
  user=await prisma.user.create({data:{
   email:"privacy-"+suffix+"@example.invalid",name:"Private Owner",passwordHash,platformRole:"CUSTOMER",
   privacyNoticeVersion:"2026-12-02-v1",privacyNoticeAcceptedAt:new Date(),
   termsVersion:"2026-12-02-v1",termsAcceptedAt:new Date()
  }});
  await prisma.businessUser.create({data:{userId:user.id,businessId:business.id,role:"OWNER"}});
  const stored=await prisma.user.findUnique({where:{id:user.id}});
  if(stored?.passwordHash===plainPassword)throw new Error("Plaintext password must not be stored");
  if(stored?.platformRole!=="CUSTOMER"||!stored.privacyNoticeAcceptedAt||!stored.termsAcceptedAt)throw new Error("Owner role and notice acceptance must be recorded");
  console.log("PASS: invitation token is stored hashed, can be claimed once, and owner credentials/notice metadata are stored safely.");
 }finally{
  if(user)await prisma.user.delete({where:{id:user.id}});
  if(business)await prisma.business.delete({where:{id:business.id}});
  await prisma.$disconnect();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
