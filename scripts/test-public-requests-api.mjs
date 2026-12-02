import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();
const suffix = randomUUID().replace(/-/g, "");
const baseUrl = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
let businessA;
let businessB;

async function post(slug, payload, headers = { "Content-Type": "application/json" }) {
  return fetch(`${baseUrl}/api/public/${slug}/requests`, {
    method: "POST",
    headers,
    body: typeof payload === "string" ? payload : JSON.stringify(payload)
  });
}

async function postOrder(slug, payload) {
  return fetch(`${baseUrl}/api/store/${slug}/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
}

async function main() {
  try {
    businessA = await prisma.business.create({ data: { name: "CI Public Requests A", slug: `ci-public-a-${suffix}` } });
    businessB = await prisma.business.create({ data: { name: "CI Public Requests B", slug: `ci-public-b-${suffix}` } });
    const [siteA, siteB, siteNoPolicy, siteClinic, siteStore] = await Promise.all([
      prisma.website.create({ data: { businessId: businessA.id, title: "CI Public A", slug: `ci-public-site-a-${suffix}`, status: "PUBLISHED", privacyPolicyUrl: "https://example.test/privacy", enabledModules: ["CONTENT", "INQUIRIES", "BOOKINGS"] } }),
      prisma.website.create({ data: { businessId: businessB.id, title: "CI Public B", slug: `ci-public-site-b-${suffix}`, status: "PUBLISHED", privacyPolicyUrl: "https://example.test/privacy", enabledModules: ["CONTENT"] } }),
      prisma.website.create({ data: { businessId: businessA.id, title: "CI Public No Policy", slug: `ci-public-site-no-policy-${suffix}`, status: "PUBLISHED", enabledModules: ["CONTENT", "INQUIRIES", "PRODUCTS", "ORDERS"] } }),
      prisma.website.create({ data: { businessId: businessA.id, title: "CI Public Clinic", slug: `ci-public-site-clinic-${suffix}`, status: "PUBLISHED", industryType: "CLINIC", privacyPolicyUrl: "https://example.test/privacy", enabledModules: ["CONTENT", "INQUIRIES", "BOOKINGS", "PRODUCTS", "ORDERS"] } }),
      prisma.website.create({ data: { businessId: businessA.id, title: "CI Public Store", slug: `ci-public-site-store-${suffix}`, status: "PUBLISHED", industryType: "RETAIL", privacyPolicyUrl: "https://example.test/privacy", enabledModules: ["CONTENT", "PRODUCTS", "ORDERS"] } })
    ]);

    const noPolicy = await post(siteNoPolicy.slug, { type: "INQUIRY", privacyAccepted: true, customerName: "No Policy", customerPhone: "09120000000", message: "No policy request" });
    if (noPolicy.status !== 403) throw new Error(`Missing business privacy policy expected 403, received ${noPolicy.status}`);
    const clinic = await post(siteClinic.slug, { type: "BOOKING", privacyAccepted: true, customerName: "Clinic Test", customerPhone: "09120000000", requestedAt: new Date(Date.now() + 86400000).toISOString() });
    if (clinic.status !== 403) throw new Error(`Clinic intake restriction expected 403, received ${clinic.status}`);

    const noConsent = await post(siteA.slug, { type: "INQUIRY", customerName: "No Consent", customerPhone: "09120000000", message: "No consent request" });
    if (noConsent.status !== 400) throw new Error(`Missing privacy acknowledgement expected 400, received ${noConsent.status}`);

    const inquiry = await post(siteA.slug, {
      type: "INQUIRY", privacyAccepted: true, customerName: "آزمون مشتری", customerPhone: "09120000000",
      customerEmail: "ci@example.test", subject: "آزمون", message: "درخواست آزمایشی"
    });
    if (inquiry.status !== 201) throw new Error(`Inquiry API expected 201, received ${inquiry.status}: ${await inquiry.text()}`);

    const booking = await post(siteA.slug, {
      type: "BOOKING", privacyAccepted: true, customerName: "آزمون رزرو", customerPhone: "09121111111",
      requestedAt: new Date(Date.now() + 86400000).toISOString()
    });
    if (booking.status !== 201) throw new Error(`Booking API expected 201, received ${booking.status}: ${await booking.text()}`);

    const disabled = await post(siteB.slug, {
      type: "BOOKING", privacyAccepted: true, customerName: "آزمون", customerPhone: "09122222222",
      requestedAt: new Date(Date.now() + 86400000).toISOString()
    });
    if (disabled.status !== 403) throw new Error(`Disabled booking module expected 403, received ${disabled.status}`);

    const invalid = await post(siteA.slug, {
      type: "INQUIRY", privacyAccepted: true, customerName: "آزمون", customerPhone: "bad",
      message: "درخواست نامعتبر"
    });
    if (invalid.status !== 400) throw new Error(`Invalid phone expected 400, received ${invalid.status}`);

    const wrongContentType = await post(siteA.slug, "{}", { "Content-Type": "text/plain" });
    if (wrongContentType.status !== 415) throw new Error(`Wrong content type expected 415, received ${wrongContentType.status}`);

    const spam = await post(siteA.slug, {
      type: "INQUIRY", website: "bot-filled-this", customerName: "Bot",
      customerPhone: "09123333333", message: "Spam payload"
    });
    if (spam.status !== 202) throw new Error(`Honeypot expected 202, received ${spam.status}`);

    const noPolicyOrder = await postOrder(siteNoPolicy.slug, { customerName: "No Policy", customerPhone: "09120000000", deliveryAddress: "Test address 123", idempotencyKey: randomUUID().replace(/-/g, ""), privacyAccepted: true, items: [{ productId: "not-a-product", quantity: 1 }] });
    if (noPolicyOrder.status !== 403) throw new Error(`Store order without policy expected 403, received ${noPolicyOrder.status}`);
    const clinicOrder = await postOrder(siteClinic.slug, { customerName: "Clinic Test", customerPhone: "09120000000", deliveryAddress: "Test address 123", idempotencyKey: randomUUID().replace(/-/g, ""), privacyAccepted: true, items: [{ productId: "not-a-product", quantity: 1 }] });
    if (clinicOrder.status !== 403) throw new Error(`Clinic order restriction expected 403, received ${clinicOrder.status}`);
    const product = await prisma.product.create({ data: { businessId: businessA.id, name: "CI privacy test product", price: 1500, stock: 5 } });
    const noOrderConsent = await postOrder(siteStore.slug, { customerName: "No Consent", customerPhone: "09120000000", deliveryAddress: "Test address 123", idempotencyKey: randomUUID().replace(/-/g, ""), items: [{ productId: product.id, quantity: 1 }] });
    if (noOrderConsent.status !== 400) throw new Error(`Order without privacy acknowledgement expected 400, received ${noOrderConsent.status}`);
    const validOrder = await postOrder(siteStore.slug, { customerName: "Store Test", customerPhone: "09120000000", deliveryAddress: "Test address 123", idempotencyKey: randomUUID().replace(/-/g, ""), privacyAccepted: true, items: [{ productId: product.id, quantity: 1 }] });
    if (validOrder.status !== 201) throw new Error(`Order with privacy acknowledgement expected 201, received ${validOrder.status}: ${await validOrder.text()}`);
    const storedOrder = await prisma.storeOrder.findFirst({ where: { websiteId: siteStore.id } });
    if (!storedOrder || storedOrder.privacyNoticeVersion !== "2026-12-02-v1" || !storedOrder.privacyNoticeAcceptedAt) throw new Error("Order privacy acknowledgement was not persisted.");

    const stored = await prisma.customerRequest.findMany({ where: { websiteId: siteA.id } });
    if (stored.length !== 2 || stored.filter(item => item.type === "BOOKING").length !== 1 || stored.some(item => item.privacyNoticeVersion !== "2026-12-02-v1" || !item.privacyNoticeAcceptedAt)) {
      throw new Error(`Expected exactly two legitimate requests, found ${stored.length}`);
    }
    const otherTenant = await prisma.customerRequest.count({ where: { websiteId: siteB.id } });
    if (otherTenant !== 0) throw new Error("Request data leaked into another tenant.");
    console.log("PASS: inquiry, booking and checkout APIs enforce business privacy policy, acknowledgement, health-data restrictions and tenant isolation.");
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
