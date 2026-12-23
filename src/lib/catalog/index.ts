import { getCollection, type CollectionEntry } from "astro:content";
import { getContentProvider } from "../providers";

export type Category = CollectionEntry<"categories">["data"];
export type CategoryId = Category["id"];
export type Publisher = CollectionEntry<"publishers">["data"];
export type Group = CollectionEntry<"group">["data"] & { biography: string };
export type Member = CollectionEntry<"members">["data"] & { biography: string };
export type Era = CollectionEntry<"eras">["data"];
export type Series = CollectionEntry<"series">["data"];
export type Video = CollectionEntry<"videos">["data"] & { sourceUrl: string };
export type PhotoGallery = CollectionEntry<"photos">["data"] & { sourceUrl: string };
export type { MediaSource, Provider, PublicationStatus, SeriesStatus } from "../../content.config";

interface MediaFilters {
  category?: CategoryId;
  member?: Member["id"];
  era?: Era["id"];
}

export type VideoFilters = MediaFilters;
export type PhotoFilters = MediaFilters;

export interface SeriesDetails {
  series: Series;
  seasons: number[];
  episodeCount: number;
  latestEpisode?: Video;
  totalDurationSeconds?: number;
}

export interface EpisodeNeighbors {
  previous?: Video;
  next?: Video;
}

type Episode = Video & { series: string; season: number; episode: number };

function compareId(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function comparePublishedMedia(a: Video | PhotoGallery, b: Video | PhotoGallery): number {
  return compareId(b.publishedAt, a.publishedAt) || compareId(a.id, b.id);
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

function seriesById(
  entries: CollectionEntry<"series">[],
  categoryIds: ReadonlySet<string>,
  eras: ReadonlyMap<string, Era>,
): Map<string, Series> {
  return new Map(uniqueEntries("series", entries).map(({ data, filePath, id }) => {
    const file = filePath ?? id;
    for (const category of data.categories) {
      if (!categoryIds.has(category)) {
        throw new Error(`[series] ${file}: categories references unknown category "${category}"`);
      }
    }
    if (data.era !== undefined && !eras.has(data.era)) {
      throw new Error(`[series] ${file}: era references unknown era "${data.era}"`);
    }
    return [data.id, data];
  }));
}

export async function getSeriesById(id: string): Promise<Series | undefined> {
  const [entries, categories, eraEntries] = await Promise.all([
    getCollection("series"), getCategories(), getCollection("eras"),
  ]);
  const categoryIds = new Set<string>(categories.map(category => category.id));
  const eras = new Map(uniqueEntries("eras", eraEntries).map(({ data }) => [data.id, data]));
  const series = seriesById(entries, categoryIds, eras).get(id);
  return series?.status === "published" ? series : undefined;
}

async function getMediaCatalog() {
  const [videoEntries, photoEntries, categories, publisherEntries, memberEntries, eraEntries, seriesEntries] = await Promise.all([
    getCollection("videos"), getCollection("photos"), getCategories(), getCollection("publishers"),
    getCollection("members"), getCollection("eras"), getCollection("series"),
  ]);
  uniqueEntries("videos", videoEntries);
  uniqueEntries("photos", photoEntries);
  const categoryIds = new Set<string>(categories.map(category => category.id));
  const publishers = new Map(uniqueEntries("publishers", publisherEntries).map(({ data }) => [data.id, data]));
  const members = new Map(uniqueEntries("members", memberEntries).map(({ data }) => [data.id, data]));
  const eras = new Map(uniqueEntries("eras", eraEntries).map(({ data }) => [data.id, data]));
  const series = seriesById(seriesEntries, categoryIds, eras);
  const episodeFiles = new Map<string, string>();
  const sourceFiles = new Map<string, string>();

  function resolveMedia(entry: CollectionEntry<"videos"> | CollectionEntry<"photos">): string {
    const { collection, data } = entry;
    const file = entry.filePath ?? entry.id;
    const location = `[${collection}] ${file}`;
    for (const id of data.categories ?? []) {
      if (!categoryIds.has(id)) {
        throw new Error(`${location}: categories references unknown category "${id}"`);
      }
    }
    for (const id of data.members ?? []) {
      if (!members.has(id)) {
        throw new Error(`${location}: members references unknown member "${id}"`);
      }
    }
    if (data.era !== undefined && !eras.has(data.era)) {
      throw new Error(`${location}: era references unknown era "${data.era}"`);
    }

    const publisher = publishers.get(data.source.publisher);
    if (!publisher) {
      throw new Error(`${location}: source.publisher references unknown publisher "${data.source.publisher}"`);
    }

    let source;
    try {
      source = getContentProvider(publisher).resolveSource(data.source);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`${location}: source: ${reason}`, { cause: error });
    }
    const original = sourceFiles.get(source.key);
    if (original !== undefined) {
      throw new Error(`${location}: source duplicates "${source.url}" (also in ${original})`);
    }
    sourceFiles.set(source.key, file);
    return source.url;
  }

  const videos = videoEntries.map((entry): Video => {
    const { data: video, id, filePath } = entry;
    const file = filePath ?? id;
    if (video.series !== undefined) {
      if (!series.has(video.series)) {
        throw new Error(`[videos] ${file}: series references unknown series "${video.series}"`);
      }
      const slot = `${video.series}/${video.season}/${video.episode}`;
      const original = episodeFiles.get(slot);
      if (original !== undefined) {
        throw new Error(`[videos] ${file}: duplicate episode ${video.episode} in season ${video.season} of series "${video.series}" (also in ${original})`);
      }
      episodeFiles.set(slot, file);
    }
    return { ...video, sourceUrl: resolveMedia(entry) };
  });
  const photos = photoEntries.map((entry): PhotoGallery => ({
    ...entry.data,
    sourceUrl: resolveMedia(entry),
  }));
  return {
    videos: videos.filter(video => video.status === "published"),
    photos: photos.filter(photo => photo.status === "published"),
    members,
    eras,
    series,
  };
}

function filterMedia<T extends Video | PhotoGallery>(
  entries: T[],
  { members, eras }: { members: ReadonlyMap<string, Pick<Member, "status">>; eras: ReadonlyMap<string, Era> },
  filters?: MediaFilters,
): T[] {
  return entries
    .filter(entry => (filters?.category === undefined || entry.categories?.includes(filters.category))
      && (filters?.member === undefined || (
        members.get(filters.member)?.status === "published" && entry.members?.includes(filters.member)
      ))
      && (filters?.era === undefined || (
        eras.get(filters.era)?.status === "published" && entry.era === filters.era
      )))
    .sort(comparePublishedMedia);
}

export async function getVideos(filters?: VideoFilters): Promise<Video[]> {
  const catalog = await getMediaCatalog();
  return filterMedia(catalog.videos, catalog, filters);
}

export async function getPhotoGalleries(filters?: PhotoFilters): Promise<PhotoGallery[]> {
  const catalog = await getMediaCatalog();
  return filterMedia(catalog.photos, catalog, filters);
}

export async function getVideoById(id: string): Promise<Video | undefined> {
  return (await getVideos()).find(video => video.id === id);
}

async function getSeriesEpisodes(id: string): Promise<{ series: Series; episodes: Episode[] } | undefined> {
  const catalog = await getMediaCatalog();
  const series = catalog.series.get(id);
  if (series?.status !== "published") return;

  const episodes = catalog.videos
    .filter((video): video is Episode =>
      video.series === id && video.season !== undefined && video.episode !== undefined
    )
    .sort((a, b) => a.season - b.season || a.episode - b.episode);
  return { series, episodes };
}

export async function getEpisodes(seriesId: string): Promise<Video[]> {
  return (await getSeriesEpisodes(seriesId))?.episodes ?? [];
}

export async function getSeriesDetails(seriesId: string): Promise<SeriesDetails | undefined> {
  const result = await getSeriesEpisodes(seriesId);
  if (!result) return;

  const { series, episodes } = result;
  const details: SeriesDetails = {
    series,
    seasons: [...new Set(episodes.map(episode => episode.season))],
    episodeCount: episodes.length,
  };
  for (const episode of episodes) {
    if (details.latestEpisode === undefined || comparePublishedMedia(episode, details.latestEpisode) < 0) {
      details.latestEpisode = episode;
    }
  }
  if (episodes.length > 0 && episodes.every(episode => episode.durationSeconds !== undefined)) {
    details.totalDurationSeconds = episodes.reduce((total, episode) => total + (episode.durationSeconds ?? 0), 0);
  }
  return details;
}

export async function getEpisodeNeighbors(seriesId: string, videoId: string): Promise<EpisodeNeighbors | undefined> {
  const episodes = await getEpisodes(seriesId);
  const index = episodes.findIndex(episode => episode.id === videoId);
  if (index === -1) return;

  return { previous: episodes[index - 1], next: episodes[index + 1] };
}
