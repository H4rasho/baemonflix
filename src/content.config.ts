import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { ui } from "./i18n";
import { isHttpsOrigin, parseHttpsUrl } from "./lib/providers/urls";

const stableId = z.string().regex(/^[A-Za-z0-9_-]+$/);
const publicationStatus = z.enum(["draft", "published"]);
const editorialFields = {
  id: stableId,
  name: z.string().trim().min(1),
  status: publicationStatus,
  references: z.array(z.string().refine(
    url => parseHttpsUrl(url) !== undefined,
    "Expected an HTTPS reference URL",
  )).nonempty(),
};
const account = z.string().regex(/^[A-Za-z0-9_.-]+$/, "Expected a handle without @");
const sourceFields = { publisher: stableId };
const sourceUrl = z.string().min(1);
export const mediaSource = z.discriminatedUnion("provider", [
  z.object({
    ...sourceFields, provider: z.literal("youtube"), account, id: stableId, url: sourceUrl,
  }).partial({ id: true, url: true }).strict(),
  z.object({ ...sourceFields, provider: z.literal("instagram"), account, url: sourceUrl }).strict(),
  z.object({ ...sourceFields, provider: z.literal("tiktok"), url: sourceUrl }).strict(),
  z.object({ ...sourceFields, provider: z.literal("external"), url: sourceUrl }).strict(),
]).refine(
  source => source.provider !== "youtube" || (source.id === undefined) !== (source.url === undefined),
  "Provide either a YouTube video ID or a YouTube video URL",
);
export type MediaSource = z.infer<typeof mediaSource>;
export type Provider = MediaSource["provider"];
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

const publishers = defineCollection({
  loader: glob({
    base: "./src/content/publishers",
    pattern: "**/*.{yaml,yml}",
    generateId: ({ entry }) => entry,
  }),
  schema: z.object({
    id: stableId,
    name: z.string().trim().min(1),
    accounts: z.object({
      youtube: z.array(account).nonempty().optional(),
      instagram: z.array(account).nonempty().optional(),
      tiktok: z.array(account).nonempty().optional(),
      external: z.array(z.string().refine(isHttpsOrigin, "Expected an HTTPS origin")).nonempty().optional(),
    }).strict().refine(accounts => Object.keys(accounts).length > 0, "Provide at least one official account or origin"),
  }).strict(),
});

const group = defineCollection({
  loader: glob({
    base: "./src/content/group",
    pattern: "**/*.md",
    generateId: ({ entry }) => entry,
  }),
  schema: z.object({
    ...editorialFields,
    debutedAt: z.string().date(),
  }).strict(),
});

const members = defineCollection({
  loader: glob({
    base: "./src/content/members",
    pattern: "**/*.md",
    generateId: ({ entry }) => entry,
  }),
  schema: z.object(editorialFields).strict(),
});

const eras = defineCollection({
  loader: glob({
    base: "./src/content/eras",
    pattern: "**/*.{yaml,yml}",
    generateId: ({ entry }) => entry,
  }),
  schema: z.object({
    ...editorialFields,
    startedAt: z.string().date(),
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
    source: mediaSource,
    categories: z.array(categoryId).nonempty().refine(
      ids => new Set(ids).size === ids.length,
      "A video cannot list the same category twice",
    ),
    members: z.array(stableId).refine(
      ids => new Set(ids).size === ids.length,
      "A video cannot list the same member twice",
    ).optional(),
    era: stableId.optional(),
    status: publicationStatus,
    durationSeconds: z.number().int().positive().optional(),
    thumbnail: z.string().regex(
      /^\/(?:[\w-]+\/)*[\w-]+\.(?:avif|gif|jpe?g|png|webp)$/i,
      "Expected a public image path such as /thumbnails/video.webp",
    ).optional(),
  }).strict(),
});

export const collections = { categories, publishers, group, members, eras, videos };
export type PublicationStatus = z.infer<typeof publicationStatus>;
