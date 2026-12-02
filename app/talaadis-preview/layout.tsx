import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TALAADIS | Beauty Studio & Academy",
  description: "TALAADIS nail studio and professional academy | خدمات تخصصی ناخن و آموزش حرفه‌ای",
  alternates: { languages: { "fa-IR": "/talaadis-preview", "en": "/talaadis-preview?lang=en" } },
  applicationName: "TALAADIS"
};

export default function TalaadisLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
