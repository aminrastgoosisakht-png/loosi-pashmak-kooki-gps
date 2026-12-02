import type { MetadataRoute } from "next";

// Route-scoped install metadata for the standalone TALAADIS preview.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/talaadis-preview",
    name: "TALAADIS | Beauty Studio & Academy",
    short_name: "TALAADIS",
    description: "پیش‌نمایش خدمات ناخن و آکادمی TALAADIS",
    lang: "fa",
    dir: "rtl",
    start_url: "/talaadis-preview",
    scope: "/talaadis-preview",
    display: "standalone",
    background_color: "#f8f5f2",
    theme_color: "#342a31",
    icons: [
      { src: "/talaadis-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }
    ]
  };
}
