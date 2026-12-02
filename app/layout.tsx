import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DENASIL | اکوسیستم هوشمند کسب‌وکارها",
  description: "سامانه ساخت و مدیریت هوشمند کسب‌وکارها",
  applicationName: "DENASIL",
  appleWebApp: { capable: true, title: "DENASIL", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}