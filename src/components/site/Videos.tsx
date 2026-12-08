import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { youtubeEmbed, isYoutube, type Video } from "@/lib/video";
import { l, useT } from "@/lib/i18n";

export function VideoPlayer({ video, background = false }: { video: Video; background?: boolean }) {
  const [failed, setFailed] = useState(false);
  const t = useT();
  return <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
    {isYoutube(video.url) ? <iframe title={video.title || "Video"} src={youtubeEmbed(video.url, background)} className="h-full w-full border-0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      : failed ? <div className="flex h-full items-center justify-center"><Button asChild variant="secondary"><a href={video.url} target="_blank" rel="noreferrer"><ExternalLink />{t(l("Videoni ochish", "Открыть видео"))}</a></Button></div>
        : <video src={video.url} aria-label={video.title || "Video"} className="h-full w-full object-contain" controls={!background} autoPlay={background} muted={background} loop={background} playsInline preload="metadata" onError={() => setFailed(true)} />}
  </div>;
}

export function Videos({ videos }: { videos: Video[] }) {
  const t = useT();
  if (!videos.length) return null;
  return <section className="mt-8" aria-label={t(l("Videolar", "Видео"))}>
    <h2 className="mb-5 text-2xl font-semibold">{t(l("Videolar", "Видео"))}</h2>
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {videos.map((video) => <article key={video.url + video.title} className="min-w-0">
        <VideoPlayer video={video} />
        {video.title && <h3 className="mt-3 break-words text-lg font-semibold">{video.title}</h3>}
      </article>)}
    </div>
  </section>;
}