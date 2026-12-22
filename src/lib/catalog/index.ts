import { getCollection, type CollectionEntry } from "astro:content";
import { getContentProvider } from "../providers";

export type Category = CollectionEntry<"categories">["data"];
export type CategoryId = Category["id"];
export type Publisher = CollectionEntry<"publishers">["data"];
export type Group = CollectionEntry<"group">["data"] & { biography: string };
export type Member = CollectionEntry<"members">["data"] & { biography: string };
export type Era = CollectionEntry<"eras">["data"];
export type Video = CollectionEntry<"videos">["data"] & { sourceUrl: string };
export type { MediaSource, Provider, PublicationStatus } from "../../content.config";

export interface VideoFilters {
  category?: CategoryId;
  member?: Member["id"];
  era?: Era["id"];
}

function compareId(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function uniqueEntries<T extends { data: { id: string }; id: string; filePath?: string }>(
  collection: string,
  entries: T[],
): T[] {
  const files = new Map<string, string>();
  for (const entry of entries) {
    const { id } = entry.data;
    const file = entry.filePath ?? entry.id;
    const original = files.get(id);
    if (original !== undefined) {
      throw new Error(`[${collection}] ${file}: duplicate id "${id}" (also in ${original})`);
    }
    files.set(id, file);
  }
  return entries;
}

function biography(entry: CollectionEntry<"group"> | CollectionEntry<"members">): string {
  const body = entry.body?.trim();
  if (!body) {
    throw new Error(`[${entry.collection}] ${entry.filePath ?? entry.id}: expected a Markdown biography`);
  }
  return body;
}

export async function getCategories(): Promise<Category[]> {
  return uniqueEntries("categories", await getCollection("categories"))
    .map(entry => entry.data)
    .sort((a, b) => a.order - b.order || compareId(a.id, b.id));
}

export async function getGroup(): Promise<Group> {
  const published = uniqueEntries("group", await getCollection("group"))
    .filter(entry => entry.data.status === "published");
  const [entry] = published;
  if (!entry || published.length > 1) {
    const ids = published.map(entry => entry.data.id).sort(compareId).join(", ");
    throw new Error(`[group] expected exactly one published profile, found ${published.length}${ids ? `: ${ids}` : ""}`);
  }
  return { ...entry.data, biography: biography(entry) };
}

export async function getMembers(): Promise<Member[]> {
  return uniqueEntries("members", await getCollection("members"))
    .filter(entry => entry.data.status === "published")
    .map(entry => ({ ...entry.data, biography: biography(entry) }))
    .sort((a, b) => compareId(a.id, b.id));
}

export async function getMemberById(id: string): Promise<Member | undefined> {
  return (await getMembers()).find(member => member.id === id);
}

export async function getEras(): Promise<Era[]> {
  return uniqueEntries("eras", await getCollection("eras"))
    .map(entry => entry.data)
    .filter(era => era.status === "published")
    .sort((a, b) => compareId(b.startedAt, a.startedAt) || compareId(a.id, b.id));
}

export async function getVideos(filters?: VideoFilters): Promise<Video[]> {
  const [entries, categories, publisherEntries, memberEntries, eraEntries] = await Promise.all([
    getCollection("videos"), getCategories(), getCollection("publishers"),
    getCollection("members"), getCollection("eras"),
  ]);
  uniqueEntries("videos", entries);
  const categoryIds = new Set<string>(categories.map(category => category.id));
  const publishers = new Map(uniqueEntries("publishers", publisherEntries).map(({ data }) => [data.id, data]));
  const members = new Map(uniqueEntries("members", memberEntries).map(({ data }) => [data.id, data]));
  const eras = new Map(uniqueEntries("eras", eraEntries).map(({ data }) => [data.id, data]));
  const sourceFiles = new Map<string, string>();

  const videos = entries.map(({ data: video, id, filePath }): Video => {
    const file = filePath ?? id;
    for (const id of video.categories) {
      if (!categoryIds.has(id)) {
        throw new Error(`[videos] ${file}: categories references unknown category "${id}"`);
      }
    }
    for (const id of video.members ?? []) {
      if (!members.has(id)) {
        throw new Error(`[videos] ${file}: members references unknown member "${id}"`);
      }
    }
    if (video.era !== undefined && !eras.has(video.era)) {
      throw new Error(`[videos] ${file}: era references unknown era "${video.era}"`);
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
    .filter(video => video.status === "published"
      && (filters?.category === undefined || video.categories.includes(filters.category))
      && (filters?.member === undefined || (
        members.get(filters.member)?.status === "published" && video.members?.includes(filters.member)
      ))
      && (filters?.era === undefined || (
        eras.get(filters.era)?.status === "published" && video.era === filters.era
      )))
    .sort((a, b) => compareId(b.publishedAt, a.publishedAt) || compareId(a.id, b.id));
}

export async function getVideoById(id: string): Promise<Video | undefined> {
  return (await getVideos()).find(video => video.id === id);
}
