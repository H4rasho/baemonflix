import { getCollection, type CollectionEntry } from "astro:content";

export type Category = CollectionEntry<"categories">["data"];
export type CategoryId = Category["id"];
export type Video = CollectionEntry<"videos">["data"];
export type { PublicationStatus } from "../../content.config";

export interface VideoFilters {
  category?: CategoryId;
}

function compareId(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function uniqueEntries<T extends { id: string }>(
  collection: string,
  entries: { data: T; id: string; filePath?: string }[],
): T[] {
  const files = new Map<string, string>();
  return entries.map(entry => {
    const { id } = entry.data;
    const file = entry.filePath ?? entry.id;
    const original = files.get(id);
    if (original !== undefined) {
      throw new Error(`[${collection}] ${file}: duplicate id "${id}" (also in ${original})`);
    }
    files.set(id, file);
    return entry.data;
  });
}

export async function getCategories(): Promise<Category[]> {
  return uniqueEntries("categories", await getCollection("categories"))
    .sort((a, b) => a.order - b.order || compareId(a.id, b.id));
}

export async function getVideos(filters?: VideoFilters): Promise<Video[]> {
  const [entries, categories] = await Promise.all([getCollection("videos"), getCategories()]);
  const videos = uniqueEntries("videos", entries);
  const categoryIds = new Set<string>(categories.map(category => category.id));

  for (const { data: video, filePath } of entries) {
    for (const id of video.categories) {
      if (!categoryIds.has(id)) {
        throw new Error(`[videos] ${filePath ?? video.id}: categories references unknown category "${id}"`);
      }
    }
  }

  return videos
    .filter(video => video.status === "published" && (
      filters?.category === undefined || video.categories.includes(filters.category)
    ))
    .sort((a, b) => compareId(b.publishedAt, a.publishedAt) || compareId(a.id, b.id));
}

export async function getVideoById(id: string): Promise<Video | undefined> {
  return (await getVideos()).find(video => video.id === id);
}
