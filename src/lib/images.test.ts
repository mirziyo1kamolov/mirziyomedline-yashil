import { describe, expect, it } from "vitest";
import { resolveImage } from "./images";

describe("clinic image recovery", () => {
  it("resolves a service image and both old storage hosts to the same hosted asset", () => {
    const filename = "13c3af33-1d52-43bc-8133-2b581fa9936e.png";
    const hosted = resolveImage(filename);
    expect(hosted).toMatch(/^https:\/\/mirziyo-medline\.lovable\.app\/__l5e\/assets-v1\//);
    expect(resolveImage(`https://netto-api.akfamedline.com/storage/public/${filename}?preview=1`)).toBe(hosted);
    expect(resolveImage(`https://netto-api.akfamedline.uz/storage/public/${filename}`)).toBe(hosted);
  });

  it("recovers a doctor photo already persisted with the obsolete host", () => {
    expect(resolveImage("https://netto-api.akfamedline.com/storage/public/d983bee1-185c-4125-8c13-d28055f55bfc.jpg?preview=1")).toMatch(/^https:\/\/mirziyo-medline\.lovable\.app\/__l5e\/assets-v1\//);
  });

  it("preserves uploaded and unrelated URLs without changing their access parameters", () => {
    const upload = "https://example.org/storage/sign/media/doctor.jpg?token=test";
    expect(resolveImage(upload)).toBe(upload);
    expect(resolveImage("/__l5e/assets-v1/custom/photo.png")).toBe("/__l5e/assets-v1/custom/photo.png");
    expect(resolveImage("")).toBe("");
  });

  it("uses a real clinic image for the cover missing from the original source", () => {
    expect(resolveImage("76c95dda-fee3-4bb9-b4ff-c282924310da.jpg")).toBe(resolveImage("hospital.jpg"));
  });
});