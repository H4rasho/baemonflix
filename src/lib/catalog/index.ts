import { getCollection, type CollectionEntry } from "astro:content";
import { getContentProvider } from "../providers";

export type Category = CollectionEntry<"categories">["data"];
export type CategoryId = Category["id"];
export type Publisher = CollectionEntry<"publishers">["data"];
export type Video = CollectionEntry<"videos">["data"] & { sourceUrl: string };
export type { MediaSource, Provider, PublicationStatus } from "../../content.config";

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
  const [entries, categories, publisherEntries] = await Promise.all([
    getCollection("videos"), getCategories(), getCollection("publishers"),
  ]);
  uniqueEntries("videos", entries);
  const categoryIds = new Set<string>(categories.map(category => category.id));
  const publishers = new Map(uniqueEntries("publishers", publisherEntries).map(publisher => [publisher.id, publisher]));
  const sourceFiles = new Map<string, string>();

  const videos = entries.map(({ data: video, id, filePath }): Video => {
    const file = filePath ?? id;
    for (const id of video.categories) {
      if (!categoryIds.has(id)) {
        throw new Error(`[videos] ${file}: categories references unknown category "${id}"`);
      }
    }

    const publisher = publishers.get(video.source.publisher);
    if (!publisher) {
      throw new Error(`[videos] ${file}: source.publisher references unknown publisher "${video.source.publisher}"`);
    }

    let source;
    try {
      source = getContentProvider(publisher).resolveSource(video.source);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`[videos] ${file}: source: ${reason}`, { cause: error });
    }
    const original = sourceFiles.get(source.key);
    if (original !== undefined) {
      throw new Error(`[videos] ${file}: source duplicates "${source.url}" (also in ${original})`);
    }
    sourceFiles.set(source.key, file);
    return { ...video, sourceUrl: source.url };
  });

  return videos
    .filter(video => video.status === "published" && (
      filters?.category === undefined || video.categories.includes(filters.category)
    ))
    .sort((a, b) => compareId(b.publishedAt, a.publishedAt) || compareId(a.id, b.id));
}

export async function getVideoById(id: string): Promise<Video | undefined> {
  return (await getVideos()).find(video => video.id === id);
}
