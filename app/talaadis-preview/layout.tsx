import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TALAADIS | Beauty Studio & Academy",
  description: "خدمات تخصصی ناخن و آموزش حرفه‌ای در آکادمی TALAADIS",
  applicationName: "TALAADIS"
};

export default function TalaadisLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
