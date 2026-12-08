import { checkups, computeSpecialties, departments, doctors, services, specialties, type Checkup, type Dept, type Doctor, type Service } from "./data";

/** Content kinds managed from /admin. Site lists fall back to the built-in data when a kind is empty. */
export const contentKinds = ["doctor", "department", "service", "checkup", "ad_video", "bg_video"] as const;
export type ContentKind = (typeof contentKinds)[number];
export type { Video } from "./video";
import type { Video } from "./video";
export { isYoutube, youtubeEmbed } from "./video";
export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
export type ContentRow = { id: string; kind: string; slug: string; sort: number; data: Json };
export type SiteContent = { rows: ContentRow[]; initializedKinds?: string[] };

export const media: { ads: Video[]; bg: Video[] } = { ads: [], bg: [] };

function replace<T>(target: T[], next: T[], initialized = false) {
  if (next.length || initialized) target.splice(0, target.length, ...next);
}

let lastKey = "";
/** Swaps the site's shared lists with the database content (idempotent). */
export function applyContent(c: SiteContent | undefined) {
  if (!c) return;
  const key = JSON.stringify(c);
  if (key === lastKey) return;
  lastKey = key;
  const of = <T>(k: ContentKind) => c.rows.filter((r) => r.kind === k).sort((a, b) => a.sort - b.sort).map((r) => r.data as unknown as T);
  replace<Doctor>(doctors, of<Doctor>("doctor"), c.initializedKinds?.includes("doctor"));
  replace<Dept>(departments, of<Dept>("department"), c.initializedKinds?.includes("department"));
  replace<Service>(services, of<Service>("service"), c.initializedKinds?.includes("service"));
  replace<Checkup>(checkups, of<Checkup>("checkup"), c.initializedKinds?.includes("checkup"));
  replace(specialties, computeSpecialties(doctors), true);
  media.ads = of<Video>("ad_video").filter((v) => v.active !== false && v.url);
  media.bg = of<Video>("bg_video").filter((v) => v.active !== false && v.url);
}

