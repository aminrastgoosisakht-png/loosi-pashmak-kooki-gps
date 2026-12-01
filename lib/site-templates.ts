export type SiteTemplate = {
  id: string;
  title: string;
  category: string;
  description: string;
  sections: string[];
  features: string[];
};

export const siteTemplates: SiteTemplate[] = [
  {
    id: "corporate",
    title: "شرکتی و خدماتی",
    category: "شرکتی",
    description: "وب‌سایت رسمی برای معرفی شرکت، خدمات، سوابق و راه‌های ارتباطی.",
    sections: ["صفحه اصلی", "درباره ما", "خدمات", "نمونه‌کارها", "تماس با ما"],
    features: ["معرفی خدمات", "فرم درخواست مشاوره", "گالری تصاویر"]
  },
  {
    id: "store",
    title: "فروشگاهی",
    category: "فروش",
    description: "ویترین محصولات برای معرفی کالاها و آماده‌سازی توسعه فروش آنلاین.",
    sections: ["صفحه اصلی", "فروشگاه", "دسته‌بندی محصولات", "درباره فروشگاه", "تماس با ما"],
    features: ["کاتالوگ محصول", "دسته‌بندی کالا", "آمادگی اتصال سبد خرید در نسخه بعد"]
  },
  {
    id: "industrial",
    title: "صنعتی و تولیدی",
    category: "صنعت",
    description: "معرفی توانمندی تولید، تجهیزات، محصولات صنعتی و دریافت درخواست استعلام.",
    sections: ["صفحه اصلی", "معرفی مجموعه", "محصولات صنعتی", "توانمندی‌ها", "درخواست استعلام", "تماس با ما"],
    features: ["کاتالوگ فنی", "فرم درخواست قیمت", "معرفی خطوط تولید"]
  }
];

export function getSiteTemplate(id: string) {
  return siteTemplates.find((template) => template.id === id);
}
