export type Video = { title: string; url: string; active?: boolean };

export function youtubeId(value: string): string | undefined {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    const id = host === "youtu.be" ? url.pathname.split("/")[1]
      : ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)
        ? url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
        : undefined;
    return id && /^[\w-]{11}$/.test(id) ? id : undefined;
  } catch { return undefined; }
}

export const isYoutube = (value: string) => Boolean(youtubeId(value));
export function youtubeEmbed(value: string, background = false) {
  const id = youtubeId(value);
  if (!id) return value;
  return `https://www.youtube.com/embed/${id}?playsinline=1${background ? `&autoplay=1&mute=1&loop=1&controls=0&playlist=${id}` : ""}`;
}

export function activeVideos(rows: { kind: string; data: unknown; sort: number }[], kind: "ad_video" | "bg_video"): Video[] {
  return rows.filter((row) => row.kind === kind).sort((a, b) => a.sort - b.sort)
    .map((row) => row.data as Video).filter((v) => v && v.active !== false && typeof v.url === "string" && v.url.trim());
}