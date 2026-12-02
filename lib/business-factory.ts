import { getDefaultModules, industryOptions, type IndustryType, type SiteModule } from "@/lib/industry-config";
import { getRecommendedTemplate, getSiteTemplate } from "@/lib/site-templates";

export type BusinessFactoryPreset = {
  industryType: IndustryType;
  industryTitle: string;
  templateId: string;
  templateTitle: string;
  modules: SiteModule[];
  sections: string[];
  features: string[];
};

export function getBusinessFactoryPreset(industryType: IndustryType): BusinessFactoryPreset | null {
  const industry = industryOptions.find((item) => item.id === industryType);
  if (!industry) return null;
  const templateId = getRecommendedTemplate(industryType);
  const template = getSiteTemplate(templateId);
  if (!template) return null;
  return {
    industryType,
    industryTitle: industry.title,
    templateId,
    templateTitle: template.title,
    modules: getDefaultModules(industryType),
    sections: [...template.sections],
    features: [...template.features],
  };
}

export function buildStarterWebsiteContent(businessName: string, details?: { description?: string; phone?: string; address?: string; offerings?: string[]; courses?: string[] }) {
  const name = businessName.trim();
  return {
    schemaVersion: 1,
    locale: "fa",
    direction: "rtl",
    heroTitle: name,
    description: details?.description?.trim() ?? "",
    phone: details?.phone?.trim() ?? "",
    address: details?.address?.trim() ?? "",
    socialLinks: [],
    gallery: [],
    services: (details?.offerings ?? []).slice(0, 20).map((title) => ({ title: title.trim() })).filter((item) => item.title.length > 0),
    courses: (details?.courses ?? []).slice(0, 20).map((title) => ({ title: title.trim() })).filter((item) => item.title.length > 0),
    setupStatus: "NEEDS_OWNER_CONTENT",
    setupChecklist: {
      businessDescription: false,
      contactDetails: false,
      realPhotos: false,
      serviceOrProductDetails: false,
      privacyPolicy: false,
      ownerApproval: false,
    },
  };
}

export function validateBusinessFactoryInput(input: {
  name: unknown;
  industryType: unknown;
  templateId?: unknown;
  description?: unknown;
  phone?: unknown;
  address?: unknown;
  offerings?: unknown;
  courses?: unknown;
}) {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const industryType = String(input.industryType ?? "") as IndustryType;
  const preset = getBusinessFactoryPreset(industryType);
  const templateId = typeof input.templateId === "string" && input.templateId.trim()
    ? input.templateId.trim()
    : preset?.templateId;
  if (name.length < 2 || name.length > 120) return { ok: false as const, error: "نام کسب‌وکار باید بین ۲ تا ۱۲۰ نویسه باشد." };
  if (!preset || !templateId || !getSiteTemplate(templateId)) return { ok: false as const, error: "نوع فعالیت یا قالب انتخاب‌شده معتبر نیست." };
  if (industryType === "CLINIC") return { ok: false as const, error: "امکانات کلینیک و داده‌های سلامت تا تکمیل ارزیابی حقوقی و امنیتی غیرفعال هستند." };
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const address = typeof input.address === "string" ? input.address.trim() : "";
  const offeringsText = typeof input.offerings === "string" ? input.offerings : "";
  const coursesText = typeof input.courses === "string" ? input.courses : "";
  if (description.length > 1000 || phone.length > 40 || address.length > 300 || offeringsText.length > 2000 || coursesText.length > 2000) return { ok: false as const, error: "یکی از اطلاعات معرفی بیش از حد طولانی است." };
  const offerings = offeringsText.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean).slice(0, 20);
  const courses = coursesText.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean).slice(0, 20);
  return { ok: true as const, name, industryType, templateId, preset, description, phone, address, offerings, courses };
}
