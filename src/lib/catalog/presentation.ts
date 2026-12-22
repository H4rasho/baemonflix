import type { Video } from "./index";

export const watch = (video: Video) => `https://www.youtube.com/watch?v=${video.youtubeId}`;

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = String(seconds % 60).padStart(2, "0");
  return `${minutes}:${remainder}`;
}
