export type IndustryType =
  | "GENERAL" | "RETAIL" | "SERVICES" | "RESTAURANT" | "CLINIC"
  | "HOSPITALITY" | "INDUSTRIAL" | "CONTRACTING" | "REAL_ESTATE"
  | "EDUCATION" | "REPAIR";

export type SiteModule =
  | "CONTENT" | "CATALOG" | "PRODUCTS" | "ORDERS" | "BOOKINGS"
  | "INQUIRIES" | "CRM" | "INVENTORY" | "QUOTATIONS"
  | "COURSES" | "PROPERTY_LISTINGS" | "REPAIR_JOBS";

export const industryOptions: { id: IndustryType; title: string; modules: SiteModule[] }[] = [
  { id: "GENERAL", title: "عمومی", modules: ["CONTENT", "INQUIRIES", "CRM"] },
  { id: "RETAIL", title: "فروشگاهی و خرده‌فروشی", modules: ["CONTENT", "PRODUCTS", "CATALOG", "ORDERS", "INVENTORY", "CRM"] },
  { id: "SERVICES", title: "خدماتی", modules: ["CONTENT", "CATALOG", "INQUIRIES", "BOOKINGS", "CRM"] },
  { id: "RESTAURANT", title: "رستوران و کافه", modules: ["CONTENT", "PRODUCTS", "ORDERS", "BOOKINGS", "CRM"] },
  { id: "CLINIC", title: "کلینیک و مطب", modules: ["CONTENT", "CATALOG", "BOOKINGS", "CRM"] },
  { id: "HOSPITALITY", title: "هتل و اقامتگاه", modules: ["CONTENT", "CATALOG", "BOOKINGS", "ORDERS", "CRM"] },
  { id: "INDUSTRIAL", title: "صنعتی و تولیدی", modules: ["CONTENT", "CATALOG", "INQUIRIES", "QUOTATIONS", "CRM"] },
  { id: "CONTRACTING", title: "پیمانکاری و پروژه", modules: ["CONTENT", "CATALOG", "INQUIRIES", "QUOTATIONS", "CRM"] },
  { id: "REAL_ESTATE", title: "املاک", modules: ["CONTENT", "PROPERTY_LISTINGS", "INQUIRIES", "CRM"] },
  { id: "EDUCATION", title: "آموزشگاه", modules: ["CONTENT", "COURSES", "BOOKINGS", "ORDERS", "CRM"] },
  { id: "REPAIR", title: "تعمیرگاه و خدمات فنی", modules: ["CONTENT", "CATALOG", "INQUIRIES", "REPAIR_JOBS", "ORDERS", "CRM"] },
];

export const moduleTitles: Record<SiteModule, string> = {
  CONTENT: "مدیریت محتوا", CATALOG: "کاتالوگ خدمات و کالا", PRODUCTS: "محصولات",
  ORDERS: "سفارش‌ها", BOOKINGS: "رزرو و نوبت‌دهی", INQUIRIES: "درخواست و استعلام",
  CRM: "مدیریت ارتباط با مشتری", INVENTORY: "انبار و موجودی",
  QUOTATIONS: "پیش‌فاکتور و قیمت‌دهی", COURSES: "دوره‌ها و ثبت‌نام",
  PROPERTY_LISTINGS: "فایل‌های املاک", REPAIR_JOBS: "پرونده تعمیرات",
};

export function getDefaultModules(industry: IndustryType): SiteModule[] {
  return industryOptions.find((item) => item.id === industry)?.modules ?? ["CONTENT"];
}

export function isModuleEnabled(enabledModules: SiteModule[], module: SiteModule): boolean {
  return enabledModules.includes(module);
}
