import { getCollection, type CollectionEntry } from "astro:content";
import { getContentProvider } from "../providers";

export type Category = CollectionEntry<"categories">["data"];
export type CategoryId = Category["id"];
export type Publisher = CollectionEntry<"publishers">["data"];
export type Group = CollectionEntry<"group">["data"] & { biography: string };
export type Member = CollectionEntry<"members">["data"] & { biography: string };
export type Era = CollectionEntry<"eras">["data"];
export type Series = CollectionEntry<"series">["data"];
type Album = CollectionEntry<"albums">["data"];
export type WatchAlbum = Omit<Album, "tracks"> & { tracks: { title: string; video?: Video }[] };
export type Video = CollectionEntry<"videos">["data"] & { bodyEntryId?: string; sourceUrl: string; embedUrl: string | null };
export type PhotoGallery = CollectionEntry<"photos">["data"] & { sourceUrl: string };
export type Playlist = CollectionEntry<"playlists">["data"] & { videos: Video[] };
export type HomepageConfig = CollectionEntry<"homepage">["data"];
export type { MediaSource, Provider, PublicationStatus, SeriesStatus } from "../../content.config";

type HomepageSection = HomepageConfig["sections"][number];
type ManualSelection = HomepageConfig["featured"];
type VideoOrder = Extract<HomepageSection["selection"], { mode: "automatic" }>["order"];

export interface Homepage {
  featured: Video[];
  series: (Series & { episodes: Episode[] })[];
  sections: { key: HomepageSection["key"]; videos: Video[] }[];
  videos: Video[];
}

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

function comparePublishedMedia(a: Video | PhotoGallery, b: Video | PhotoGallery, order: VideoOrder = "newest"): number {
  const dateOrder = compareId(a.publishedAt, b.publishedAt);
  return (order === "oldest" ? dateOrder : -dateOrder) || compareId(a.id, b.id);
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
    throw new Error(`[${entry.collection}] ${entry.filePath ?? entry.id}: body must contain a Markdown biography`);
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
    .map(entry => ({ ...entry.data, biography: biography(entry) }))
    .filter(group => group.status === "published");
  const [group] = published;
  if (!group || published.length > 1) {
    const ids = published.map(group => group.id).sort(compareId).join(", ");
    throw new Error(`[group] src/content/group: status must be published on exactly one profile, found ${published.length}${ids ? `: ${ids}` : ""}`);
  }
  return group;
}

export async function getMembers(): Promise<Member[]> {
  return uniqueEntries("members", await getCollection("members"))
    .map(entry => ({ ...entry.data, biography: biography(entry) }))
    .filter(member => member.status === "published")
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

  function resolveMedia(entry: CollectionEntry<"videos"> | CollectionEntry<"photos">) {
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
    sourceFiles.set(source.key, location);
    return source;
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
        throw new Error(`[videos] ${file}: episode duplicates season ${video.season}, episode ${video.episode} of series "${video.series}" (also in ${original})`);
      }
      episodeFiles.set(slot, file);
    }
    const { url, embedUrl } = resolveMedia(entry);
    return { ...video, bodyEntryId: entry.body?.trim() ? id : undefined, sourceUrl: url, embedUrl };
  });
  const photos = photoEntries.map((entry): PhotoGallery => ({
    ...entry.data,
    sourceUrl: resolveMedia(entry).url,
  }));
  const published = videos.filter(video => video.status === "published");
  const byId = new Map(published.map(video => [video.id, video]));
  const relatedByVideo = new Map<string, Video[]>();
  for (const video of videos) {
    if (!video.relatedVideos) continue;
    if (video.relatedVideos.includes(video.id)) {
      throw new Error(`[videos] ${video.id}: a video cannot reference itself as related`);
    }
    relatedByVideo.set(video.id, resolveVideoIds(video.relatedVideos, byId, `[videos] ${video.id}.relatedVideos`));
  }
  return {
    videos: published,
    relatedByVideo,
    photos: photos.filter(photo => photo.status === "published"),
    categoryIds,
    members,
    eras,
    series,
  };
}

function filterMedia<T extends Video | PhotoGallery>(
  entries: T[],
  { members, eras }: { members: ReadonlyMap<string, Pick<Member, "status">>; eras: ReadonlyMap<string, Era> },
  filters?: MediaFilters,
  order?: VideoOrder,
): T[] {
  return entries
    .filter(entry => (filters?.category === undefined || entry.categories?.includes(filters.category))
      && (filters?.member === undefined || (
        members.get(filters.member)?.status === "published" && entry.members?.includes(filters.member)
      ))
      && (filters?.era === undefined || (
        eras.get(filters.era)?.status === "published" && entry.era === filters.era
      )))
    .sort((a, b) => comparePublishedMedia(a, b, order));
}

export async function getWatchPages() {
  const [{ videos, relatedByVideo, series }, entries] = await Promise.all([getMediaCatalog(), getCollection("albums")]);
  const byId = new Map(videos.map(video => [video.id, video]));
  const albumsByVideo = new Map<string, WatchAlbum[]>();
  for (const { data } of uniqueEntries("albums", entries)) {
    const album: WatchAlbum = { ...data, tracks: [] };
    for (const { title, videoId } of data.tracks) {
      const video = videoId ? byId.get(videoId) : undefined;
      album.tracks.push({ title, video });
      if (!videoId) continue;
      if (!video) {
        throw new Error(`[albums] ${album.id}: video "${videoId}" is missing or unpublished`);
      }
      const albums = albumsByVideo.get(videoId) ?? [];
      if (albums.includes(album)) {
        throw new Error(`[albums] ${album.id}: duplicate video "${videoId}"`);
      }
      albumsByVideo.set(videoId, [...albums, album]);
    }
  }

  const navigation = new Map<string, EpisodeNeighbors & { series: Series }>();
  for (const item of series.values()) {
    if (item.status !== "published") continue;
    const episodes = orderedEpisodes(videos, item.id);
    episodes.forEach((episode, index) => {
      navigation.set(episode.id, { series: item, previous: episodes[index - 1], next: episodes[index + 1] });
    });
  }

  return videos.flatMap(video => {
    if (video.source.provider !== "youtube" || !video.embedUrl) return [];
    const albums = albumsByVideo.get(video.id) ?? [];
    const related = relatedByVideo.get(video.id) ?? [];
    return [{ video, embedUrl: video.embedUrl, albums, related, navigation: navigation.get(video.id) }];
  });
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

function resolveVideoIds(ids: string[], videos: ReadonlyMap<string, Video>, location: string): Video[] {
  return ids.map((id, index) => {
    const video = videos.get(id);
    if (!video) {
      throw new Error(`${location}[${index}] must reference a published video. "${id}" is missing or unpublished.`);
    }
    return video;
  });
}

async function getPlaylists(videos: ReadonlyMap<string, Video>): Promise<Map<string, Playlist>> {
  const entries = uniqueEntries("playlists", await getCollection("playlists"));
  return new Map(entries.map(({ data, filePath, id }) => [
    data.id,
    { ...data, videos: resolveVideoIds(data.videoIds, videos, `[playlists] ${filePath ?? id}: videoIds`) },
  ]));
}

export async function getPlaylistById(id: string): Promise<Playlist | undefined> {
  const { videos } = await getMediaCatalog();
  const playlists = await getPlaylists(new Map(videos.map(video => [video.id, video])));
  return playlists.get(id);
}

export async function getHomepage(): Promise<Homepage> {
  const [catalog, entries] = await Promise.all([getMediaCatalog(), getCollection("homepage")]);
  const [entry] = uniqueEntries("homepage", entries);
  if (!entry || entries.length !== 1) {
    const files = entries.map(({ filePath, id }) => filePath ?? id).sort(compareId).join(", ");
    throw new Error(`[homepage] src/content/homepage: expected exactly one configuration, found ${entries.length}${files ? `: ${files}` : ""}`);
  }

  const location = `[homepage] ${entry.filePath ?? entry.id}:`;
  const videosById = new Map(catalog.videos.map(video => [video.id, video]));
  const playlists = await getPlaylists(videosById);

  function resolveManual(selection: ManualSelection, field: string): Video[] {
    if (selection.mode === "videos") {
      return resolveVideoIds(selection.videoIds, videosById, `${location} ${field}.videoIds`);
    }

    const playlist = playlists.get(selection.playlist);
    if (!playlist) {
      throw new Error(`${location} ${field}.playlist references unknown playlist "${selection.playlist}"`);
    }
    return playlist.videos;
  }

  const featured = resolveManual(entry.data.featured, "featured");
  const editorialIds = new Set(featured.map(video => video.id));
  const manualSections = new Map<HomepageSection["key"], Video[]>();
  for (const { key, selection } of entry.data.sections) {
    if (selection.mode === "automatic") continue;
    const videos = resolveManual(selection, `sections.${key}.selection`);
    manualSections.set(key, videos);
    for (const video of videos) editorialIds.add(video.id);
  }

  const sections = entry.data.sections.map(({ key, selection }) => {
    if (selection.mode !== "automatic") return { key, videos: manualSections.get(key)! };

    const { filters, order, limit, excludeEditorialPicks } = selection;
    const filterReferences = [
      ["category", filters?.category, catalog.categoryIds],
      ["member", filters?.member, catalog.members],
      ["era", filters?.era, catalog.eras],
    ] as const;
    for (const [field, id, references] of filterReferences) {
      if (id !== undefined && !references.has(id)) {
        throw new Error(`${location} sections.${key}.selection.filters.${field} references unknown ${field} "${id}"`);
      }
    }

    const matches = filterMedia(catalog.videos, catalog, filters, order);
    const videos = excludeEditorialPicks ? matches.filter(video => !editorialIds.has(video.id)) : matches;
    return { key, videos: videos.slice(0, limit) };
  }).filter(section => section.videos.length > 0);

  const series = [...catalog.series.values()]
    .filter(item => item.status === "published")
    .map(item => ({ ...item, episodes: orderedEpisodes(catalog.videos, item.id) }))
    .filter(item => item.episodes.length)
    .sort((a, b) => a.title.localeCompare(b.title, "en"));
  return { featured, sections, series, videos: filterMedia(catalog.videos, catalog) };
}

export async function getLandingCatalog(): Promise<{ homepage: Homepage; categories: Category[] }> {
  // The prerender checks the full catalog, including profiles without public pages.
  const [homepage, categories] = await Promise.all([
    getHomepage(), getCategories(), getGroup(), getMembers(),
  ]);
  return { homepage, categories };
}

async function getSeriesEpisodes(id: string): Promise<{ series: Series; episodes: Episode[] } | undefined> {
  const catalog = await getMediaCatalog();
  const series = catalog.series.get(id);
  if (series?.status !== "published") return;

  return { series, episodes: orderedEpisodes(catalog.videos, id) };
}

function orderedEpisodes(videos: Video[], id: string): Episode[] {
  return videos
    .filter((video): video is Episode =>
      video.series === id && video.season !== undefined && video.episode !== undefined
    )
    .sort((a, b) => a.season - b.season || a.episode - b.episode);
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
