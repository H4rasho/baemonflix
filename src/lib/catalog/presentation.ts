import type { Video } from ".";

export function getVideoLink(video: Video): { href: string; target?: "_blank"; rel?: "noopener" } {
  if (video.source.provider === "youtube" && video.embedUrl) {
    return { href: `/watch/${video.id}/` };
  }
  return { href: video.sourceUrl, target: "_blank", rel: "noopener" };
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = String(seconds % 60).padStart(2, "0");
  return `${minutes}:${remainder}`;
}
