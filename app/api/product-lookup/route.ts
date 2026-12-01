import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const barcode = new URL(request.url).searchParams.get("barcode")?.trim() || "";
  if (!/^\d{8,14}$/.test(barcode)) return NextResponse.json({ found: false, message: "فرمت بارکد معتبر نیست." }, { status: 400 });
  try {
    const response = await fetch("https://world.openfoodfacts.org/api/v2/product/" + encodeURIComponent(barcode) + ".json?fields=product_name,product_name_fa,brands,categories,ingredients_text,image_front_url", {
      headers: { "User-Agent": "DENASIL/0.5 (product-catalog)" },
      signal: AbortSignal.timeout(6500),
      next: { revalidate: 86400 }
    });
    if (!response.ok) return NextResponse.json({ found: false, message: "سرویس بانک اطلاعات کالا موقتاً پاسخگو نیست." }, { status: 502 });
    const data = await response.json();
    const p = data?.product;
    if (data?.status !== 1 || !p) return NextResponse.json({ found: false, message: "این بارکد در بانک اطلاعات عمومی پیدا نشد." });
    const name = String(p.product_name_fa || p.product_name || "").trim();
    const imageUrl = String(p.image_front_url || "");
    return NextResponse.json({
      found: Boolean(name || imageUrl),
      product: {
        name,
        category: String(p.categories || "").split(",").map((v: string) => v.trim()).filter(Boolean).slice(0, 1)[0] || "",
        description: String(p.ingredients_text || "").slice(0, 900),
        imageUrl: /^https:\/\//i.test(imageUrl) ? imageUrl : ""
      },
      source: "Open Food Facts"
    });
  } catch {
    return NextResponse.json({ found: false, message: "دسترسی به بانک اطلاعات کالا برقرار نشد؛ اطلاعات را دستی وارد کنید." }, { status: 503 });
  }
}
