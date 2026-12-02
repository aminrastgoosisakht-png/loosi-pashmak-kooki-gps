const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL باید یک نشانی ایمیل معتبر باشد.");
  }
  if (password.length < 14 || password.length > 200) {
    throw new Error("ADMIN_PASSWORD باید حداقل ۱۴ و حداکثر ۲۰۰ نویسه داشته باشد.");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.platformRole !== "SUPER_ADMIN") {
    throw new Error("این ایمیل متعلق به حساب غیرمدیر است. برای مدیر مرکزی از ایمیل جداگانه استفاده کنید.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { passwordHash, name: "مدیر مرکزی DENASIL" }
    });
    console.log("رمز عبور مدیر مرکزی با موفقیت به‌روزرسانی شد.");
  } else {
    await prisma.user.create({
      data: { email, passwordHash, platformRole: "SUPER_ADMIN", name: "مدیر مرکزی DENASIL" }
    });
    console.log("حساب مدیر مرکزی DENASIL با موفقیت ساخته شد.");
  }
}

main()
  .catch(error => {
    console.error("ساخت حساب مدیر مرکزی ناموفق بود:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
