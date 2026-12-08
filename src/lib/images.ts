import hospital from "@/assets/clinic/hospital.jpg.asset.json";

type ImageAsset = { original_filename: string; url: string };
const assets = import.meta.glob<ImageAsset>("../assets/clinic/*.asset.json", { eager: true, import: "default" });
// Keep hosted media portable to Vercel and localhost, which don't serve Lovable's asset prefix themselves.
const hostedUrl = (url: string) => new URL(url, "https://mirziyo-medline.lovable.app").href;
const imageUrls = new Map(Object.values(assets).map((asset) => [asset.original_filename, hostedUrl(asset.url)]));

// The source no longer has this article's cover; use the actual clinic, not another article's photo.
imageUrls.set("76c95dda-fee3-4bb9-b4ff-c282924310da.jpg", hostedUrl(hospital.url));

/** Resolve both built-in filenames and legacy URLs saved by the admin without rewriting saved content. */
export function resolveImage(source: string): string {
  if (imageUrls.has(source)) return imageUrls.get(source) ?? source;
  try {
    const url = new URL(source);
    if (!["netto-api.akfamedline.com", "netto-api.akfamedline.uz"].includes(url.hostname)) return source;
    if (!url.pathname.startsWith("/storage/public/")) return source;
    const filename = decodeURIComponent(url.pathname.slice("/storage/public/".length));
    return imageUrls.get(filename) ?? source;
  } catch {
    return source;
  }
}