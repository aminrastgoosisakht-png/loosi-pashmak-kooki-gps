import {PrismaClient} from "@prisma/client";
import {randomUUID} from "node:crypto";
const prisma=new PrismaClient();
const suffix=randomUUID().replace(/-/g,"");
let businessA,businessB;
async function main(){
 try{
  businessA=await prisma.business.create({data:{name:"CI Inventory A",slug:"ci-inventory-a-"+suffix}});
  businessB=await prisma.business.create({data:{name:"CI Inventory B",slug:"ci-inventory-b-"+suffix}});
  const product=await prisma.product.create({data:{businessId:businessA.id,name:"Inventory Test Product",price:1000,stock:12}});
  const other=await prisma.product.create({data:{businessId:businessB.id,name:"Other Tenant Product",price:1000,stock:99}});
  await prisma.$transaction(async tx=>{
   const changed=await tx.product.updateMany({where:{id:product.id,businessId:businessA.id,stock:{gte:3}},data:{stock:{decrement:3}}});
   if(changed.count!==1)throw new Error("Atomic stock decrement failed");
   await tx.inventoryMovement.create({data:{businessId:businessA.id,productId:product.id,productName:product.name,type:"ADJUSTMENT_OUT",quantity:3,balanceAfter:9,note:"CI adjustment"}});
  });
  const [updated,ledger,isolated]=await Promise.all([
   prisma.product.findUnique({where:{id:product.id}}),
   prisma.inventoryMovement.findMany({where:{businessId:businessA.id}}),
   prisma.inventoryMovement.findMany({where:{businessId:businessB.id}})
  ]);
  if(updated?.stock!==9)throw new Error("Stock balance is incorrect");
  if(ledger.length!==1||ledger[0].balanceAfter!==9||ledger[0].quantity!==3)throw new Error("Inventory ledger record is incorrect");
  if(isolated.length!==0)throw new Error("Inventory tenant isolation failed");
  console.log("PASS: inventory movements persist with balance snapshots and remain tenant-scoped.");
 }finally{
  if(businessA)await prisma.business.delete({where:{id:businessA.id}});
  if(businessB)await prisma.business.delete({where:{id:businessB.id}});
  await prisma.$disconnect();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
