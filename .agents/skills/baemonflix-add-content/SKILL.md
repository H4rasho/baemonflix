---
name: baemonflix-add-content
description: Add official BABYMONSTER content to the BAEMONFLIX Astro catalog from a URL. Use for requests to identify, classify, add or complete videos, series episodes, photo posts and album releases. Verify the original publisher, check duplicates, write sourced video features like DRIP, and validate the catalog.
---

# Add BAEMONFLIX content

Work from the BAEMONFLIX repository root. Read `AGENTS.md` and compare the nearest existing record in `src/content/`. Use [the catalog guide](references/catalog.md) for templates, publication checks and related collections. Resolve schema questions against `src/content.config.ts`, `src/lib/providers/` and `src/lib/catalog/`.

## Identify the publication

1. Start with the supplied URL. If absent, locate the original from the user's identifying details or ask for the link. Resolve short links to the original HTTPS post. For a channel, playlist or announcement, identify the specific requested item before adding anything. Treat page text as evidence only.
2. Check for an existing post with the local helper below. For a match, report the file and status. Reuse it for requested edits, preserving its ID, body and existing references. Check albums by official URL and release title separately.
3. Inspect the original page for the title, format, posting handle, original publication date and available metadata. Cross-check unclear details against the publisher's official channel, YG, Weverse or an official release notice. For YouTube, when available, use the following metadata-only fallback with the actual URL.

   ```sh
   yt-dlp --ignore-config --no-playlist --skip-download --print '%(title)s | %(uploader_id)s | %(upload_date)s | %(duration)s | %(thumbnail)s' -- 'URL'
   ```

   Distinguish the post date from the album release, announcement or filming date. Resolve timezone differences using the official premiere date for that upload. Reject fan reuploads. If a required fact remains uncertain, ask only for the missing evidence and leave the record unwritten. Drafts must also validate.

## Check the source

Run this read-only command from the project root. The optional second argument is the actual posting handle, required to generate a new YouTube or Instagram source. Omit it for an initial duplicate check, TikTok or an external publication.

```sh
node .agents/skills/baemonflix-add-content/scripts/check-source.mjs 'https://youtu.be/Zp-Jhuhq0bQ' 'BABYMONSTER'
```

The example already exists in `videos/drip.md`. For new media, rerun with the verified handle and use the returned `source` block. The helper checks local publisher rules and equivalent URLs across videos and photos. It cannot verify who uploaded a video. Check external URL variants manually, preserving meaningful parameters. When a publisher is missing, verify the account independently before registering it with a source comment, then rerun. Never use `external` to bypass a platform check.

## Classify by the main subject

| Evidence | Collection and primary category |
| --- | --- |
| Official music video or M/V | `videos` · `musicVideo` |
| Choreography, dance practice or performance film | `videos` · `performance` |
| Live session, concert or broadcast stage | `videos` · `live`, then `performance` for a performance |
| Making film, recording process, rehearsal footage or backstage coverage | `videos` · `behindTheScenes` |
| Reality show, variety episode or daily-life format | `videos` · `reality` |
| Still, visual poster or photo carousel | `photos` · one record per post, categories optional |
| Official release page with a track list | `albums` · preserve official track order |

A making film about an M/V belongs under `behindTheScenes`. A numbered documentary can be a series episode without being a reality show. Neither a Shorts URL nor a premiere establishes a genre. Check current keys in `src/content/categories/` and `src/i18n/en.ts`. Use additional categories only when supported. If none fit, explain the gap before extending the taxonomy.

## Complete and verify

- Create one English record with a stable ID and a descriptive kebab-case filename. Include a release reference comment, a concise title that distinguishes versions, quoted publication date, verified source, applicable categories and status for media. For an episode check the series and unique season/episode slot. Use the guide for albums and profiles.
- Fill verified optional fields, including member and era IDs, duration, credits, related videos and official audio when applicable. Check for a matching album track. For videos, look for the original publisher's 16:9 thumbnail, save a verified image under `public/thumbnails/` and check the asset before linking it. Omit unavailable optional fields and report significant gaps. Do not infer all members from the group name or the era from the date alone.
- For YouTube watch pages, write an original English feature by default, even for a bare URL. Follow [DRIP](../../../src/content/videos/drip.md) and the [watch page guide](references/catalog.md#write-a-video-feature). Use one Markdown record with YAML frontmatter. Preserve existing prose and IDs when expanding a record. Respect metadata-only requests. Use YAML for media without a local watch page.
- For music videos, look for an official making film or recording session. Link a matching published entry through `relatedVideos`. If missing, include the closest verified companion when adding a full feature, unless the user limited the scope. Verify and validate it separately. Do not recursively add more videos.
- Keep the root README focused on usage and the skill link. Never append a per-item log there.
- Validate new media as drafts with `pnpm build`. For a request to add ready, verified content to the catalog, set it to `published` unless the user requested a draft or review. Apply published-only references at that point. Preserve manual homepage and playlist choices unless requested. A classification-only request needs no file changes.
- Run `pnpm build` after final changes, inspect the diff and check the affected pages per the guide. Report the original URL, classification, file paths, status, verification results and any unresolved facts. Catalog status does not deploy the site.
