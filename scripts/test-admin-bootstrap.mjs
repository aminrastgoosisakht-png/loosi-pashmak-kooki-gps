import { PrismaClient } from "@prisma/client";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const suffix = randomUUID().replace(/-/g, "");
const customerEmail = `ci-customer-${suffix}@example.test`;
const adminEmail = `ci-admin-${suffix}@example.test`;
const password = "CI-only-Strong-Admin-Password-2026!";

function runSeed(email, adminPassword = password) {
  return spawnSync(process.execPath, ["prisma/seed.js"], {
    encoding: "utf8",
    env: { ...process.env, ADMIN_EMAIL: email, ADMIN_PASSWORD: adminPassword }
  });
}

async function main() {
  try {
    await prisma.user.create({
      data: { email: customerEmail, name: "CI customer", passwordHash: "not-a-real-password-hash", platformRole: "CUSTOMER" }
    });
    const blocked = runSeed(customerEmail);
    if (blocked.status === 0) throw new Error("Bootstrap must not promote a customer account.");
    const unchanged = await prisma.user.findUnique({ where: { email: customerEmail } });
    if (unchanged?.platformRole !== "CUSTOMER") throw new Error("Customer account role changed unexpectedly.");

    const created = runSeed(adminEmail);
    if (created.status !== 0) throw new Error(`Admin bootstrap failed: ${created.stderr || created.stdout}`);
    const admin = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (admin?.platformRole !== "SUPER_ADMIN") throw new Error("Super-admin account was not created.");
    if (!(await bcrypt.compare(password, admin.passwordHash))) throw new Error("Super-admin password was not hashed correctly.");

    const rotatedPassword = password + "ROTATED";
    const rotated = runSeed(adminEmail, rotatedPassword);
    if (rotated.status !== 0) throw new Error("Existing super-admin password rotation failed.");
    const afterRotation = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!afterRotation || !(await bcrypt.compare(rotatedPassword, afterRotation.passwordHash))) {
      throw new Error("Super-admin password was not rotated.");
    }
    console.log("PASS: admin bootstrap creates and rotates super-admin credentials without promoting customer accounts.");
  } finally {
    await prisma.user.deleteMany({ where: { email: { in: [customerEmail, adminEmail] } } });
    await prisma.$disconnect();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
