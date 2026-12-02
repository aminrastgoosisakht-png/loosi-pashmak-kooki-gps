export type SiteTemplate = {
  id: string; title: string; category: string; description: string;
  sections: string[]; features: string[];
};

export const siteTemplates: SiteTemplate[] = [
  { id: "corporate", title: "شرکتی و عمومی", category: "شرکتی", description: "معرفی مجموعه، خدمات و راه‌های ارتباطی.", sections: ["صفحه اصلی", "درباره ما", "خدمات", "نمونه‌کارها", "تماس با ما"], features: ["معرفی مجموعه", "گالری تصاویر", "فرم درخواست"] },
  { id: "services", title: "خدماتی و رزرو", category: "خدمات", description: "ارائه خدمات، دریافت درخواست و نوبت‌دهی.", sections: ["صفحه اصلی", "خدمات", "تعرفه‌ها", "نمونه‌کارها", "رزرو وقت", "تماس با ما"], features: ["فهرست خدمات", "درخواست رزرو", "گالری نمونه‌کار"] },
  { id: "salon", title: "سالن زیبایی", category: "زیبایی", description: "معرفی خدمات زیبایی و نمونه‌کارها؛ مناسب سالن و استودیو.", sections: ["صفحه اصلی", "خدمات زیبایی", "گالری", "تعرفه‌ها", "رزرو وقت", "تماس با ما"], features: ["خدمات و تعرفه‌ها", "گالری", "درخواست نوبت"] },
  { id: "academy", title: "آموزشگاه و آکادمی", category: "آموزش", description: "معرفی دوره‌ها، سرفصل‌ها و دریافت درخواست ثبت‌نام.", sections: ["صفحه اصلی", "دوره‌ها", "سرفصل‌ها", "مدرس", "ثبت‌نام", "تماس با ما"], features: ["معرفی دوره", "فرم درخواست ثبت‌نام", "اطلاع‌رسانی ظرفیت"] },
  { id: "beauty-academy", title: "سالن زیبایی و آکادمی", category: "زیبایی و آموزش", description: "ترکیب معرفی خدمات سالن و دوره‌های آموزشی.", sections: ["صفحه اصلی", "خدمات سالن", "گالری", "دوره‌های آموزشی", "ثبت‌نام", "رزرو وقت", "تماس با ما"], features: ["خدمات سالن", "دوره‌های آموزشی", "رزرو و ثبت‌نام"] },
  { id: "store", title: "فروشگاهی", category: "فروش", description: "ویترین محصولات و مسیر ثبت سفارش.", sections: ["صفحه اصلی", "فروشگاه", "دسته‌بندی محصولات", "درباره فروشگاه", "تماس با ما"], features: ["کاتالوگ محصول", "دسته‌بندی کالا", "سفارش محصولات"] },
  { id: "restaurant", title: "رستوران و کافه", category: "غذا و نوشیدنی", description: "معرفی منو، ساعات فعالیت و دریافت سفارش.", sections: ["صفحه اصلی", "منو", "درباره ما", "سفارش", "تماس با ما"], features: ["منوی محصولات", "ثبت سفارش", "درخواست رزرو"] },
  { id: "industrial", title: "صنعتی و تولیدی", category: "صنعت", description: "معرفی توانمندی تولید، تجهیزات و دریافت استعلام.", sections: ["صفحه اصلی", "معرفی مجموعه", "محصولات صنعتی", "توانمندی‌ها", "درخواست استعلام", "تماس با ما"], features: ["کاتالوگ فنی", "فرم استعلام", "معرفی توانمندی‌ها"] },
  { id: "contractor", title: "پیمانکاری و پروژه", category: "پروژه", description: "معرفی پروژه‌ها، تخصص‌ها و درخواست همکاری.", sections: ["صفحه اصلی", "خدمات", "پروژه‌ها", "تخصص‌ها", "درخواست همکاری", "تماس با ما"], features: ["معرفی پروژه", "سوابق قابل تأیید", "فرم درخواست"] },
  { id: "real-estate", title: "املاک", category: "املاک", description: "معرفی دفتر و دریافت درخواست اطلاعات یا بازدید.", sections: ["صفحه اصلی", "فایل‌ها", "خدمات", "درباره ما", "تماس با ما"], features: ["فهرست فایل‌ها", "درخواست بازدید", "معرفی دفتر"] },
  { id: "repair", title: "تعمیرگاه و خدمات فنی", category: "خدمات فنی", description: "معرفی تخصص‌ها و دریافت درخواست تعمیر.", sections: ["صفحه اصلی", "خدمات فنی", "فرایند پذیرش", "ثبت درخواست", "تماس با ما"], features: ["معرفی خدمات", "ثبت درخواست تعمیر", "پیگیری پس از اتصال سامانه"] },
  { id: "hospitality", title: "هتل و اقامتگاه", category: "اقامت", description: "معرفی امکانات اقامتگاه و دریافت درخواست رزرو.", sections: ["صفحه اصلی", "اتاق‌ها", "امکانات", "قوانین", "درخواست رزرو", "تماس با ما"], features: ["معرفی امکانات", "گالری", "درخواست رزرو"] },
];

export function getSiteTemplate(id: string) {
  return siteTemplates.find((template) => template.id === id);
}

export function getRecommendedTemplate(industryType: string) {
  const map: Record<string, string> = {
    GENERAL: "corporate", RETAIL: "store", SERVICES: "services",
    RESTAURANT: "restaurant", CLINIC: "services", HOSPITALITY: "hospitality",
    INDUSTRIAL: "industrial", CONTRACTING: "contractor",
    REAL_ESTATE: "real-estate", EDUCATION: "academy", REPAIR: "repair", BEAUTY_ACADEMY: "beauty-academy",
  };
  return map[industryType] ?? "corporate";
}
