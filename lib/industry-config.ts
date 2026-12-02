export type IndustryType =
  | "GENERAL" | "RETAIL" | "SERVICES" | "RESTAURANT" | "CLINIC"
  | "HOSPITALITY" | "INDUSTRIAL" | "CONTRACTING" | "REAL_ESTATE"
  | "EDUCATION" | "REPAIR";

export type SiteModule =
  | "CONTENT" | "CATALOG" | "PRODUCTS" | "ORDERS" | "BOOKINGS"
  | "INQUIRIES" | "CRM" | "INVENTORY" | "QUOTATIONS"
  | "COURSES" | "PROPERTY_LISTINGS" | "REPAIR_JOBS";

// Only operational modules are enabled by default. Planned modules remain in SiteModule
// but are not advertised as active until their complete workflows exist.
export const industryOptions: { id: IndustryType; title: string; modules: SiteModule[] }[] = [
  { id: "GENERAL", title: "عمومی", modules: ["CONTENT", "INQUIRIES"] },
  { id: "RETAIL", title: "فروشگاهی و خرده‌فروشی", modules: ["CONTENT", "PRODUCTS", "ORDERS"] },
  { id: "SERVICES", title: "خدماتی", modules: ["CONTENT", "INQUIRIES", "BOOKINGS"] },
  { id: "RESTAURANT", title: "رستوران و کافه", modules: ["CONTENT", "PRODUCTS", "ORDERS", "BOOKINGS"] },
  { id: "CLINIC", title: "کلینیک و مطب", modules: ["CONTENT", "INQUIRIES", "BOOKINGS"] },
  { id: "HOSPITALITY", title: "هتل و اقامتگاه", modules: ["CONTENT", "INQUIRIES", "BOOKINGS"] },
  { id: "INDUSTRIAL", title: "صنعتی و تولیدی", modules: ["CONTENT", "INQUIRIES"] },
  { id: "CONTRACTING", title: "پیمانکاری و پروژه", modules: ["CONTENT", "INQUIRIES"] },
  { id: "REAL_ESTATE", title: "املاک", modules: ["CONTENT", "INQUIRIES"] },
  { id: "EDUCATION", title: "آموزشگاه", modules: ["CONTENT", "INQUIRIES", "BOOKINGS"] },
  { id: "REPAIR", title: "تعمیرگاه و خدمات فنی", modules: ["CONTENT", "INQUIRIES"] },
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
