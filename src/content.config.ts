import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { ui } from "./i18n";

const stableId = z.string().regex(/^[A-Za-z0-9_-]+$/);
const publicationStatus = z.enum(["draft", "published"]);
const categoryId = stableId.refine(
  (id): id is keyof typeof ui.categories => Object.hasOwn(ui.categories, id) && Object.hasOwn(ui.videoTypes, id),
  id => ({ message: `Unknown category "${id}". Add navigation and video labels in src/i18n/en.ts.` }),
);

const categories = defineCollection({
  loader: glob({
    base: "./src/content/categories",
    pattern: "**/*.{yaml,yml}",
    generateId: ({ entry }) => entry,
  }),
  schema: z.object({
    id: categoryId,
    order: z.number().int().nonnegative(),
  }).strict(),
});

const videos = defineCollection({
  loader: glob({
    base: "./src/content/videos",
    pattern: "**/*.{yaml,yml}",
    // Keep every file in Astro's store so duplicate editorial IDs can be diagnosed.
    generateId: ({ entry }) => entry,
  }),
  schema: z.object({
    id: stableId,
    title: z.string().trim().min(1),
    publishedAt: z.string().date(),
    youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, "Expected an 11-character YouTube video ID"),
    categories: z.array(categoryId).nonempty().refine(
      ids => new Set(ids).size === ids.length,
      "A video cannot list the same category twice",
    ),
    status: publicationStatus,
    durationSeconds: z.number().int().positive().optional(),
    thumbnail: z.string().regex(
      /^\/(?:[\w-]+\/)*[\w-]+\.(?:avif|gif|jpe?g|png|webp)$/i,
      "Expected a public image path such as /thumbnails/video.webp",
    ).optional(),
  }).strict(),
});

export const collections = { categories, videos };
export type PublicationStatus = z.infer<typeof publicationStatus>;
