import type { CategoryId } from ".";

export const catalogPaths = {
  musicVideo: "/music-videos/",
  performance: "/performances/",
  live: "/live/",
  officialAudio: "/official-audio/",
  behindTheScenes: "/behind-the-scenes/",
  reality: "/reality/",
  all: "/videos/",
} satisfies Record<CategoryId | "all", string>;
