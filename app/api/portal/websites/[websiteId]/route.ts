import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/request-body";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { getSiteTemplate } from "@/lib/site-templates";

export async function PATCH(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: "ابتدا وارد حساب شوید." }, { status: 401 });
    const session = await verifySession(token);
    const userId = String(session.sub || "");
    if (!userId || session.role !== "CUSTOMER") return NextResponse.json({ error: "دسترسی مجاز نیست." }, { status: 403 });

    const { websiteId } = await context.params;
    const membership = await prisma.businessUser.findFirst({
      where: { userId, business: { websites: { some: { id: websiteId } } } },
      select: { businessId: true, role: true }
    });
    if (!membership || !["OWNER", "ADMIN", "EDITOR"].includes(membership.role)) {
      return NextResponse.json({ error: "شما اجازه ویرایش این وب‌سایت را ندارید." }, { status: 403 });
    }

    const parsedBody = await readJsonBody(request, 16 * 1024);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.error }, { status: parsedBody.status });
    const body = parsedBody.data;
    const title = String(body.title ?? "").trim();
    const templateId = String(body.templateId ?? "");
    const heroTitle = String(body.heroTitle ?? "").trim();
    const description = String(body.description ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const privacyPolicyUrl = String(body.privacyPolicyUrl ?? "").trim();
    if (title.length < 2 || title.length > 100 || heroTitle.length < 2 || heroTitle.length > 140 || description.length > 1200 || phone.length > 40) {
      return NextResponse.json({ error: "عنوان و توضیحات را بررسی کنید؛ برخی فیلدها بیش از حد طولانی هستند." }, { status: 400 });
    }
    if (!getSiteTemplate(templateId)) return NextResponse.json({ error: "قالب انتخاب‌شده معتبر نیست." }, { status: 400 });
    if (privacyPolicyUrl.length > 500) return NextResponse.json({ error: "پیوند سیاست حریم خصوصی بیش از حد طولانی است." }, { status: 400 });
    if (privacyPolicyUrl) {
      try { const parsed = new URL(privacyPolicyUrl); if (parsed.protocol !== "https:" || !parsed.hostname) throw new Error("INVALID_URL"); }
      catch { return NextResponse.json({ error: "پیوند سیاست حریم خصوصی باید یک نشانی معتبر HTTPS باشد." }, { status: 400 }); }
    }

    const updated = await prisma.website.updateMany({
      where: { id: websiteId, businessId: membership.businessId },
      data: { title, templateId, privacyPolicyUrl: privacyPolicyUrl || null, content: { heroTitle, description, phone } }
    });
    if (!updated.count) return NextResponse.json({ error: "وب‌سایت پیدا نشد." }, { status: 404 });
    return NextResponse.json({ ok: true, website: { id: websiteId, title, templateId } });
  } catch {
    return NextResponse.json({ error: "ذخیره تغییرات انجام نشد. تنظیمات سامانه را بررسی کنید." }, { status: 500 });
  }
}
