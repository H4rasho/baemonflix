import type { MediaSource, Provider, Publisher } from "../catalog";
import { parseHttpsUrl } from "./urls";

export interface ContentProvider {
  getSourceUrl(source: MediaSource): string;
  getEmbedUrl(source: MediaSource): string | null;
  validateSource(source: MediaSource): boolean;
}

interface ResolvedSource {
  url: string;
  embedUrl: string | null;
  key: string;
}

const youtubeId = /^[A-Za-z0-9_-]{11}$/;
const platformHosts = {
  youtube: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
  instagram: ["instagram.com", "www.instagram.com"],
  tiktok: ["tiktok.com", "www.tiktok.com"],
} satisfies Record<Exclude<Provider, "external">, string[]>;

function getYoutubeId(url: URL): string | undefined {
  if (url.hostname === "youtu.be") return /^\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  if (url.pathname === "/watch") {
    const ids = url.searchParams.getAll("v");
    return ids.length === 1 ? ids[0] : undefined;
  }
  return /^\/(?:shorts|live|embed)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
}

function resolveSource(source: MediaSource, publisher: Publisher): ResolvedSource {
  if (source.publisher !== publisher.id) {
    throw new Error(`Expected publisher "${publisher.id}", received "${source.publisher}"`);
  }

  const { provider } = source;
  const url = source.url === undefined ? undefined : parseHttpsUrl(source.url);
  if (source.url !== undefined && !url) {
    throw new Error("Expected a valid HTTPS URL without credentials or a nonstandard port");
  }
  if (provider !== "external" && url && !platformHosts[provider].includes(url.hostname)) {
    throw new Error(`URL host "${url.hostname}" does not match provider "${provider}"`);
  }

  function requireAccount(handle: string) {
    const accounts = publisher.accounts[provider];
    if (!accounts?.some(account => account.toLowerCase() === handle.toLowerCase())) {
      throw new Error(`Account "${handle}" is not authorized for "${provider}" by publisher "${publisher.id}"`);
    }
  }

  switch (source.provider) {
    case "youtube": {
      if ((source.id === undefined) === (source.url === undefined)) {
        throw new Error("Provide either a YouTube video ID or a YouTube video URL");
      }
      const id = url ? getYoutubeId(url) : source.id;
      if (!id || !youtubeId.test(id)) throw new Error("Expected a YouTube video URL or an 11-character video ID");
      requireAccount(source.account);
      return {
        url: `https://www.youtube.com/watch?v=${id}`,
        embedUrl: `https://www.youtube.com/embed/${id}`,
        key: `youtube:${id}`,
      };
    }
    case "instagram": {
      const post = /^\/(p|reel|tv)\/([A-Za-z0-9_-]+)\/?$/.exec(url?.pathname ?? "");
      if (!post) throw new Error("Expected an Instagram post, reel, or video URL");
      const [, kind, id] = post;
      requireAccount(source.account);
      return {
        url: `https://www.instagram.com/${kind}/${id}/`,
        embedUrl: null,
        key: `instagram:${id}`,
      };
    }
    case "tiktok": {
      const post = /^\/@([A-Za-z0-9_.]+)\/(video|photo)\/([1-9][0-9]*)\/?$/.exec(url?.pathname ?? "");
      if (!post) throw new Error("Expected a TikTok post URL with an account and a numeric post ID");
      const [, handle, kind, id] = post;
      requireAccount(handle);
      return {
        url: `https://www.tiktok.com/@${handle}/${kind}/${id}`,
        embedUrl: `https://www.tiktok.com/player/v1/${id}`,
        key: `tiktok:${id}`,
      };
    }
    case "external": {
      if (!url || !publisher.accounts.external?.some(origin => new URL(origin).origin === url.origin)) {
        throw new Error(`External origin "${url?.origin ?? ""}" is not authorized by publisher "${publisher.id}"`);
      }
      return { url: url.href, embedUrl: null, key: `external:${url.href}` };
    }
  }
}

export function getContentProvider(publisher: Publisher) {
  const resolve = (source: MediaSource) => resolveSource(source, publisher);
  return {
    resolveSource: resolve,
    getSourceUrl: source => resolve(source).url,
    getEmbedUrl: source => resolve(source).embedUrl,
    validateSource(source) {
      try {
        resolve(source);
        return true;
      } catch {
        return false;
      }
    },
  } satisfies ContentProvider & { resolveSource(source: MediaSource): ResolvedSource };
}
