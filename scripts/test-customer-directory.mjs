import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
const prisma = new PrismaClient();
const suffix = randomUUID().replace(/-/g, "");
let businessA, businessB;
async function main() {
  try {
    businessA = await prisma.business.create({ data: { name: "CI Customer Directory A", slug: "ci-customer-a-" + suffix } });
    businessB = await prisma.business.create({ data: { name: "CI Customer Directory B", slug: "ci-customer-b-" + suffix } });
    const [siteA,siteB] = await Promise.all([
      prisma.website.create({ data: { businessId: businessA.id, title: "CI Customer Site A", slug: "ci-customer-site-a-" + suffix } }),
      prisma.website.create({ data: { businessId: businessB.id, title: "CI Customer Site B", slug: "ci-customer-site-b-" + suffix } })
    ]);
    const phone = "0912" + suffix.slice(0,7);
    const base = { customerName: "Directory Test Customer", customerPhone: phone, deliveryAddress: "CI test address", subtotal: 100, total: 100 };
    await prisma.storeOrder.create({ data: { ...base, businessId: businessA.id, websiteId: siteA.id, orderNumber: "DN-CUST-A1-" + suffix, status: "DELIVERED", total: 350 } });
    await prisma.storeOrder.create({ data: { ...base, businessId: businessA.id, websiteId: siteA.id, orderNumber: "DN-CUST-A2-" + suffix, status: "NEW", total: 120 } });
    await prisma.storeOrder.create({ data: { ...base, businessId: businessB.id, websiteId: siteB.id, orderNumber: "DN-CUST-B1-" + suffix, status: "DELIVERED", total: 700 } });
    await prisma.customerRequest.createMany({ data: [
      { businessId: businessA.id, websiteId: siteA.id, type: "INQUIRY", customerName: "Directory Test Customer", customerPhone: phone, message: "CI" },
      { businessId: businessA.id, websiteId: siteA.id, type: "BOOKING", customerName: "Directory Test Customer", customerPhone: phone },
      { businessId: businessB.id, websiteId: siteB.id, type: "INQUIRY", customerName: "Other Tenant", customerPhone: phone }
    ] });
    const scope = { businessId: businessA.id, websiteId: siteA.id };
    const [orders,delivered,requests] = await Promise.all([
      prisma.storeOrder.groupBy({ by: ["customerPhone"], where: scope, _count: { _all: true } }),
      prisma.storeOrder.groupBy({ by: ["customerPhone"], where: { ...scope, status: "DELIVERED" }, _sum: { total: true } }),
      prisma.customerRequest.groupBy({ by: ["customerPhone"], where: scope, _count: { _all: true } })
    ]);
    if (orders.length !== 1 || orders[0].customerPhone !== phone || orders[0]._count._all !== 2) throw new Error("Order aggregation is not scoped/grouped correctly.");
    if (delivered.length !== 1 || delivered[0]._sum.total !== 350) throw new Error("Delivered revenue aggregation is incorrect.");
    if (requests.length !== 1 || requests[0]._count._all !== 2) throw new Error("Request aggregation is not scoped/grouped correctly.");
    console.log("PASS: customer directory aggregates orders, delivered revenue and requests by phone within one website/business tenant.");
  } finally {
    if (businessA) await prisma.business.delete({ where: { id: businessA.id } });
    if (businessB) await prisma.business.delete({ where: { id: businessB.id } });
    await prisma.$disconnect();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
