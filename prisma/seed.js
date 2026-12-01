const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!email || password.length < 12) {
    throw new Error("برای ساخت مدیر، ADMIN_EMAIL و ADMIN_PASSWORD با حداقل ۱۲ نویسه تنظیم شوند.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, platformRole: "SUPER_ADMIN", name: "مدیر مرکزی" },
    create: { email, passwordHash, platformRole: "SUPER_ADMIN", name: "مدیر مرکزی" }
  });
  console.log("حساب مدیر مرکزی آماده شد.");
}

main().catch(error => { console.error(error); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
