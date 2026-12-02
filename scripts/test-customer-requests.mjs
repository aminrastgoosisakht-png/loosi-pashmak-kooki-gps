import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();
const suffix = randomUUID().replace(/-/g, "");
let businessA;
let businessB;

async function main() {
  try {
    businessA = await prisma.business.create({ data: { name: "CI Requests A", slug: `ci-requests-a-${suffix}` } });
    businessB = await prisma.business.create({ data: { name: "CI Requests B", slug: `ci-requests-b-${suffix}` } });
    const [siteA, siteB] = await Promise.all([
      prisma.website.create({ data: { businessId: businessA.id, title: "CI Requests Site A", slug: `ci-requests-site-a-${suffix}`, enabledModules: ["CONTENT", "INQUIRIES", "BOOKINGS"] } }),
      prisma.website.create({ data: { businessId: businessB.id, title: "CI Requests Site B", slug: `ci-requests-site-b-${suffix}`, enabledModules: ["CONTENT", "INQUIRIES"] } })
    ]);
    await prisma.customerRequest.createMany({
      data: [
        { businessId: businessA.id, websiteId: siteA.id, type: "INQUIRY", customerName: "Customer A", customerPhone: "09120000000", message: "CI inquiry" },
        { businessId: businessA.id, websiteId: siteA.id, type: "BOOKING", customerName: "Customer A", customerPhone: "09120000000", requestedAt: new Date(Date.now() + 86400000) },
        { businessId: businessB.id, websiteId: siteB.id, type: "INQUIRY", customerName: "Customer B", customerPhone: "09121111111", message: "CI inquiry B" }
      ]
    });
    const scopedA = await prisma.customerRequest.findMany({ where: { businessId: businessA.id, websiteId: siteA.id } });
    const scopedB = await prisma.customerRequest.findMany({ where: { businessId: businessB.id, websiteId: siteB.id } });
    if (scopedA.length !== 2 || scopedB.length !== 1 || scopedA.some(item => item.businessId !== businessA.id)) {
      throw new Error("Customer request tenant scoping did not return the expected records.");
    }
    const changed = await prisma.customerRequest.updateMany({
      where: { id: scopedA[0].id, businessId: businessA.id, websiteId: siteA.id, status: "NEW" },
      data: { status: "CONTACTED" }
    });
    if (changed.count !== 1) throw new Error("Customer request status update did not affect exactly one tenant-scoped row.");
    console.log("PASS: inquiry and booking requests persist, remain scoped to their website/business, and support status updates.");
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
