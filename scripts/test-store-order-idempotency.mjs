import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();
const suffix = randomUUID().replace(/-/g, "");
const slugA = `ci-test-a-${suffix}`;
const slugB = `ci-test-b-${suffix}`;
const key = randomUUID().replace(/-/g, "");

async function main() {
  let businessA;
  let businessB;
  try {
    businessA = await prisma.business.create({ data: { name: "CI Test A", slug: slugA } });
    businessB = await prisma.business.create({ data: { name: "CI Test B", slug: slugB } });
    const [siteA, siteB] = await Promise.all([
      prisma.website.create({ data: { businessId: businessA.id, title: "CI Store A", slug: `site-a-${suffix}`, templateId: "store", status: "PUBLISHED" } }),
      prisma.website.create({ data: { businessId: businessB.id, title: "CI Store B", slug: `site-b-${suffix}`, templateId: "store", status: "PUBLISHED" } })
    ]);
    const baseOrder = { customerName: "CI Customer", customerPhone: "09120000000", deliveryAddress: "CI test address", subtotal: 100, total: 100 };
    await prisma.storeOrder.create({ data: { ...baseOrder, businessId: businessA.id, websiteId: siteA.id, orderNumber: `DN-A-${suffix}`, idempotencyKey: key } });
    let duplicateRejected = false;
    try {
      await prisma.storeOrder.create({ data: { ...baseOrder, businessId: businessA.id, websiteId: siteA.id, orderNumber: `DN-A2-${suffix}`, idempotencyKey: key } });
    } catch (error) {
      duplicateRejected = error?.code === "P2002";
    }
    if (!duplicateRejected) throw new Error("Duplicate idempotency key was not rejected for the same website.");
    await prisma.storeOrder.create({ data: { ...baseOrder, businessId: businessB.id, websiteId: siteB.id, orderNumber: `DN-B-${suffix}`, idempotencyKey: key } });
    console.log("PASS: duplicate checkout key rejected within one website and allowed across separate websites.");
  } finally {
    if (businessA) await prisma.business.delete({ where: { id: businessA.id } });
    if (businessB) await prisma.business.delete({ where: { id: businessB.id } });
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
