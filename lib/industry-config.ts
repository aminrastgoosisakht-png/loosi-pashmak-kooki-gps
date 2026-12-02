export type IndustryType =
  | "GENERAL" | "RETAIL" | "SERVICES" | "RESTAURANT" | "CLINIC"
  | "HOSPITALITY" | "INDUSTRIAL" | "CONTRACTING" | "REAL_ESTATE"
  | "EDUCATION" | "REPAIR" | "BEAUTY_ACADEMY";

export type SiteModule =
  | "CONTENT" | "CATALOG" | "PRODUCTS" | "ORDERS" | "BOOKINGS"
  | "INQUIRIES" | "CRM" | "INVENTORY" | "QUOTATIONS"
  | "COURSES" | "PROPERTY_LISTINGS" | "REPAIR_JOBS";

export type IndustryOption = {
  id: IndustryType; title: string; modules: SiteModule[];
  templateId: string; setupLabel: string;
};

export const industryOptions: IndustryOption[] = [
  { id: "GENERAL", title: "عمومی", modules: ["CONTENT", "INQUIRIES"], templateId: "corporate", setupLabel: "معرفی و دریافت درخواست" },
  { id: "RETAIL", title: "فروشگاهی و خرده‌فروشی", modules: ["CONTENT", "PRODUCTS", "ORDERS"], templateId: "store", setupLabel: "ویترین و سفارش محصولات" },
  { id: "SERVICES", title: "خدماتی", modules: ["CONTENT", "CATALOG", "INQUIRIES", "BOOKINGS"], templateId: "services", setupLabel: "خدمات و درخواست مشتری" },
  { id: "RESTAURANT", title: "رستوران و کافه", modules: ["CONTENT", "PRODUCTS", "ORDERS", "BOOKINGS"], templateId: "restaurant", setupLabel: "منو و سفارش غذا" },
  { id: "CLINIC", title: "کلینیک و مطب", modules: ["CONTENT", "INQUIRIES", "BOOKINGS"], templateId: "services", setupLabel: "فعلاً غیرفعال تا تکمیل الزامات داده سلامت" },
  { id: "HOSPITALITY", title: "هتل و اقامتگاه", modules: ["CONTENT", "INQUIRIES", "BOOKINGS"], templateId: "hospitality", setupLabel: "معرفی اقامتگاه و درخواست رزرو" },
  { id: "INDUSTRIAL", title: "صنعتی و تولیدی", modules: ["CONTENT", "INQUIRIES", "QUOTATIONS"], templateId: "industrial", setupLabel: "توانمندی‌ها و استعلام قیمت" },
  { id: "CONTRACTING", title: "پیمانکاری و پروژه", modules: ["CONTENT", "INQUIRIES", "QUOTATIONS"], templateId: "contractor", setupLabel: "پروژه‌ها و درخواست همکاری" },
  { id: "REAL_ESTATE", title: "املاک", modules: ["CONTENT", "INQUIRIES", "PROPERTY_LISTINGS"], templateId: "real-estate", setupLabel: "معرفی فایل‌ها و درخواست بازدید" },
  { id: "EDUCATION", title: "آموزشگاه", modules: ["CONTENT", "INQUIRIES", "COURSES"], templateId: "academy", setupLabel: "دوره‌ها و ثبت‌نام هنرجو" },
  { id: "BEAUTY_ACADEMY", title: "سالن زیبایی و آکادمی", modules: ["CONTENT", "CATALOG", "INQUIRIES", "BOOKINGS", "COURSES"], templateId: "beauty-academy", setupLabel: "خدمات سالن، رزرو و دوره‌های آموزشی" },
  { id: "REPAIR", title: "تعمیرگاه و خدمات فنی", modules: ["CONTENT", "INQUIRIES", "REPAIR_JOBS"], templateId: "repair", setupLabel: "خدمات فنی و ثبت درخواست تعمیر" },
];

export const moduleTitles: Record<SiteModule, string> = {
  CONTENT: "مدیریت محتوا", CATALOG: "کاتالوگ خدمات و کالا", PRODUCTS: "محصولات",
  ORDERS: "سفارش‌ها", BOOKINGS: "رزرو و نوبت‌دهی", INQUIRIES: "درخواست و استعلام",
  CRM: "مدیریت ارتباط با مشتری", INVENTORY: "انبار و موجودی",
  QUOTATIONS: "پیش‌فاکتور و قیمت‌دهی", COURSES: "دوره‌ها و ثبت‌نام",
  PROPERTY_LISTINGS: "فایل‌های املاک", REPAIR_JOBS: "پرونده تعمیرات",
};

export function getDefaultModules(industry: IndustryType): SiteModule[] {
  return [...(industryOptions.find((item) => item.id === industry)?.modules ?? ["CONTENT"])];
}

export function isModuleEnabled(enabledModules: SiteModule[], module: SiteModule): boolean {
  return enabledModules.includes(module);
}
