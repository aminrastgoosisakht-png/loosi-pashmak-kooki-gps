import { NextResponse } from "next/server";
import { CustomerRequestType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { readJsonBody } from "@/lib/request-body";
import { isModuleEnabled, type SiteModule } from "@/lib/industry-config";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const parsed = await readJsonBody(request, 16 * 1024);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    const body = parsed.data;
    // Honeypot field for basic automated-spam reduction. This is not a full rate limiter.
    if (String(body.website || "").trim()) return NextResponse.json({ ok: true, message: "درخواست شما دریافت شد." }, { status: 202 });

    if (body.privacyAccepted !== true) return NextResponse.json({ error: "برای ارسال درخواست، اطلاعیه حریم خصوصی را مطالعه و تأیید کنید." }, { status: 400 });

    const { slug } = await context.params;
    const website = await prisma.website.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: { id: true, businessId: true, enabledModules: true, privacyPolicyUrl: true, industryType: true }
    });
    if (!website) return NextResponse.json({ error: "وب‌سایت پیدا نشد یا منتشر نشده است." }, { status: 404 });
    if (website.industryType === "CLINIC") return NextResponse.json({ error: "ثبت داده‌های مرتبط با سلامت تا تکمیل الزامات حقوقی و امنیتی غیرفعال است." }, { status: 403 });
    if (!website.privacyPolicyUrl) return NextResponse.json({ error: "ثبت اطلاعات تا زمان انتشار سیاست حریم خصوصی این کسب‌وکار غیرفعال است." }, { status: 403 });
    try { const policy = new URL(website.privacyPolicyUrl); if (policy.protocol !== "https:" || !policy.hostname) throw new Error("INVALID_POLICY_URL"); }
    catch { return NextResponse.json({ error: "پیوند سیاست حریم خصوصی این کسب‌وکار معتبر نیست." }, { status: 403 }); }

    const modules = website.enabledModules as SiteModule[];
    const type = String(body.type || "INQUIRY");
    if (type !== "INQUIRY" && type !== "BOOKING") return NextResponse.json({ error: "نوع درخواست معتبر نیست." }, { status: 400 });
    const requestType = type as CustomerRequestType;
    if (type === "INQUIRY" && !isModuleEnabled(modules, "INQUIRIES")) {
      return NextResponse.json({ error: "فرم درخواست در این وب‌سایت فعال نیست." }, { status: 403 });
    }
    if (type === "BOOKING" && !isModuleEnabled(modules, "BOOKINGS")) {
      return NextResponse.json({ error: "رزرو آنلاین در این وب‌سایت فعال نیست." }, { status: 403 });
    }

    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();
    const customerEmail = String(body.customerEmail || "").trim().toLowerCase();
    const subject = String(body.subject || "").trim();
    const message = String(body.message || "").trim();
    if (customerName.length < 2 || customerName.length > 100) {
      return NextResponse.json({ error: "نام و نام خانوادگی را درست وارد کنید." }, { status: 400 });
    }
    if (!/^[+0-9۰-۹٠-٩()\-\s]{8,20}$/.test(customerPhone)) {
      return NextResponse.json({ error: "شماره تماس معتبر وارد کنید." }, { status: 400 });
    }
    if (customerEmail && (customerEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail))) {
      return NextResponse.json({ error: "ایمیل واردشده معتبر نیست." }, { status: 400 });
    }
    if (subject.length > 120 || message.length > 2000 || (type === "INQUIRY" && message.length < 5)) {
      return NextResponse.json({ error: "موضوع یا متن درخواست معتبر نیست." }, { status: 400 });
    }

    let requestedAt: Date | null = null;
    if (type === "BOOKING") {
      const requestedAtRaw = String(body.requestedAt || "");
      requestedAt = new Date(requestedAtRaw);
      if (!requestedAtRaw || Number.isNaN(requestedAt.getTime()) || requestedAt.getTime() < Date.now() + 5 * 60 * 1000) {
        return NextResponse.json({ error: "برای رزرو، تاریخ و ساعت آینده را انتخاب کنید." }, { status: 400 });
      }
      if (requestedAt.getTime() > Date.now() + 180 * 24 * 60 * 60 * 1000) {
        return NextResponse.json({ error: "امکان درخواست رزرو بیش از شش ماه آینده وجود ندارد." }, { status: 400 });
      }
    }

    const created = await prisma.customerRequest.create({
      data: {
        businessId: website.businessId,
        websiteId: website.id,
        type: requestType,
        customerName,
        customerPhone,
        customerEmail: customerEmail || null,
        subject: subject || (type === "BOOKING" ? "درخواست رزرو" : null),
        message: message || null,
        privacyNoticeVersion: "2026-12-02-v1",
        privacyNoticeAcceptedAt: new Date(),
        requestedAt
      },
      select: { id: true, type: true, createdAt: true }
    });
    return NextResponse.json({
      ok: true,
      request: { id: created.id, type: created.type },
      message: type === "BOOKING" ? "درخواست رزرو شما ثبت شد؛ مجموعه برای تأیید با شما تماس می‌گیرد." : "درخواست شما با موفقیت ارسال شد."
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "ثبت درخواست انجام نشد؛ لطفاً دوباره تلاش کنید." }, { status: 500 });
  }
}
