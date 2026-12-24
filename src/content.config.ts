import { defineCollection, z } from "astro:content";
import { glob, type Loader } from "astro/loaders";
import { ui } from "./i18n";
import { isHttpsOrigin, parseHttpsUrl } from "./lib/providers/urls";

function catalogFiles(collection: string, pattern = "**/*.{yaml,yml}"): Loader {
  const loader = glob({
    base: `./src/content/${collection}`,
    pattern,
    // Preserve every file for duplicate checks on the editorial ID.
    generateId: ({ entry }) => entry,
  });
  return {
    name: loader.name,
    async load(context) {
      // Astro's glob loader leaves cached entries intact when no files match.
      context.store.clear();
      await loader.load(context);
    },
  };
}

const stableId = z.string().regex(/^[A-Za-z0-9_-]+$/, "Use letters, digits, hyphens, or underscores");
const publicationStatus = z.enum(["draft", "published"]);
const seriesStatus = z.enum(["ongoing", "completed"]);
const publicImagePath = z.string().regex(
  /^\/(?:[\w-]+\/)*[\w-]+\.(?:avif|gif|jpe?g|png|webp)$/i,
  "Expected a public image path such as /thumbnails/video.webp",
);
const episodeNumber = z.number().int().positive().safe();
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
const mediaFields = {
  id: stableId,
  title: z.string().trim().min(1),
  publishedAt: z.string().date(),
  source: mediaSource,
  categories: z.array(categoryId).nonempty().refine(
    ids => new Set(ids).size === ids.length,
    "Do not list the same category twice",
  ),
  members: z.array(stableId).refine(
    ids => new Set(ids).size === ids.length,
    "Do not list the same member twice",
  ).optional(),
  era: stableId.optional(),
  status: publicationStatus,
};

const categories = defineCollection({
  loader: catalogFiles("categories"),
  schema: z.object({
    id: categoryId,
    order: z.number().int().nonnegative(),
  }).strict(),
});

const publishers = defineCollection({
  loader: catalogFiles("publishers"),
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
  loader: catalogFiles("group", "**/*.md"),
  schema: z.object({
    ...editorialFields,
    debutedAt: z.string().date(),
  }).strict(),
});

const members = defineCollection({
  loader: catalogFiles("members", "**/*.md"),
  schema: z.object(editorialFields).strict(),
});

const eras = defineCollection({
  loader: catalogFiles("eras"),
  schema: z.object({
    ...editorialFields,
    startedAt: z.string().date(),
  }).strict(),
});

const series = defineCollection({
  loader: catalogFiles("series"),
  schema: z.object({
    id: stableId,
    title: z.string().trim().min(1),
    description: z.string().trim().min(1).optional(),
    categories: z.array(categoryId).nonempty().refine(
      ids => new Set(ids).size === ids.length,
      "A series cannot list the same category twice",
    ),
    era: stableId.optional(),
    cover: publicImagePath.optional(),
    coverLayout: z.enum(["centered", "wide"]).optional(),
    coverPosition: z.number().min(0).max(100).optional(),
    poster: publicImagePath.optional(),
    releaseStatus: seriesStatus,
    status: publicationStatus,
  }).strict(),
});

const videoIds = z.array(stableId).refine(
  ids => new Set(ids).size === ids.length,
  "Do not list the same video twice",
);
const text = z.string().trim().min(1);
const httpsUrl = z.string().refine(url => parseHttpsUrl(url) !== undefined, "Expected an HTTPS URL");
const albums = defineCollection({
  loader: catalogFiles("albums"),
  schema: z.object({
    id: stableId,
    title: text,
    description: text.optional(),
    url: httpsUrl.optional(),
    tracks: z.array(z.object({ title: text, videoId: stableId.optional() }).strict()).nonempty(),
  }).strict(),
});

const videos = defineCollection({
  loader: catalogFiles("videos", "**/*.{yaml,yml,md}"),
  schema: z.object({
    ...mediaFields,
    series: stableId.optional(),
    season: episodeNumber.optional(),
    episode: episodeNumber.optional(),
    durationSeconds: z.number().int().positive().optional(),
    thumbnail: publicImagePath.optional(),
    genres: z.array(text).nonempty().optional(),
    credits: z.array(z.object({
      role: stableId.refine(
        (role): role is keyof typeof ui.creditRoles => Object.hasOwn(ui.creditRoles, role),
        "Unknown credit role. Add its label in src/i18n/en.ts.",
      ),
      names: z.array(text).nonempty(),
    }).strict()).nonempty().optional(),
    audioUrl: httpsUrl.optional(),
    relatedVideos: videoIds.optional(),
  }).strict().superRefine((video, context) => {
    const fields = ["series", "season", "episode"] as const;
    if (fields.every(field => video[field] === undefined)) return;

    for (const field of fields) {
      if (video[field] === undefined) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field],
          message: "Provide series, season, and episode together",
        });
      }
    }
  }),
});

const photos = defineCollection({
  loader: catalogFiles("photos"),
  schema: z.object(mediaFields).partial({ categories: true }).strict(),
});

const manualVideos = z.object({ mode: z.literal("videos"), videoIds }).strict();
const manualPlaylist = z.object({ mode: z.literal("playlist"), playlist: stableId }).strict();
const automaticVideos = z.object({
  mode: z.literal("automatic"),
  filters: z.object({
    category: categoryId.optional(),
    member: stableId.optional(),
    era: stableId.optional(),
  }).strict().optional(),
  order: z.enum(["newest", "oldest"]),
  limit: z.number().int().positive().safe().optional(),
  excludeEditorialPicks: z.boolean().optional(),
}).strict();
const sectionKey = stableId.refine(
  (key): key is keyof typeof ui.homepageSections => Object.hasOwn(ui.homepageSections, key),
  key => ({ message: `Unknown homepage section "${key}". Add its label in src/i18n/en.ts.` }),
);

const playlists = defineCollection({
  loader: catalogFiles("playlists"),
  schema: z.object({
    id: stableId,
    videoIds: videoIds.refine(ids => ids.length > 0, "Provide at least one video"),
  }).strict(),
});

const homepage = defineCollection({
  loader: catalogFiles("homepage"),
  schema: z.object({
    id: stableId,
    featured: z.discriminatedUnion("mode", [manualVideos, manualPlaylist]),
    sections: z.array(z.object({
      key: sectionKey,
      selection: z.discriminatedUnion("mode", [manualVideos, manualPlaylist, automaticVideos]),
    }).strict()).refine(
      sections => new Set(sections.map(section => section.key)).size === sections.length,
      "Do not use the same homepage section key twice",
    ),
  }).strict(),
});

export const collections = { albums, categories, publishers, group, members, eras, series, videos, photos, playlists, homepage };
export type PublicationStatus = z.infer<typeof publicationStatus>;
export type SeriesStatus = z.infer<typeof seriesStatus>;
