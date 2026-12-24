# Catalog guide

Edit one file per entry under [`src/content/`](../../../../src/content/). Use `.yaml` or `.yml` for catalog records and `.md` for biographies or videos with a body. [`src/content.config.ts`](../../../../src/content.config.ts) defines their fields, and [`src/lib/catalog/`](../../../../src/lib/catalog/) validates relationships and resolves the published catalog during the build.

| Directory | Content |
| --- | --- |
| `albums/` | Ordered track lists and optional video links |
| `videos/` | Videos and series episodes |
| `categories/` | Category keys and navigation order |
| `publishers/` | Verified platform accounts and external HTTPS origins |
| `group/` | The group's Markdown profile. Exactly one profile must be published. |
| `members/` | Member profiles with Markdown biographies |
| `eras/` | Release eras and official references |
| `series/` | Series metadata. Episodes live in `videos/`. |
| `photos/` | One entry per original photo post, including posts with multiple photos |
| `playlists/` | Ordered lists of published video IDs |
| `homepage/` | One configuration for the featured carousel and homepage rows |

Use a unique, stable `id` within each collection. References and saved videos use that field. You can rename or move a file within its collection without changing its ID. Keep existing IDs even if they match the provider's video ID. Write calendar dates as quoted `"YYYY-MM-DD"` values. For videos and photos, `publishedAt` is the original publication date.

## Write a video feature

Treat a YouTube URL as a request for a complete watch page. Open with a specific musical, visual or narrative detail. Explain the circumstances of the release and give the viewer something to look or listen for. For a music video, develop a short section about the concept, choreography, recording or shoot. For a making film, performance or episode, focus on what distinguishes that upload. Match the depth to the available evidence.

Link primary sources naturally in the prose. Verify scene descriptions against the actual footage or an official account of it. Distinguish teaser images and cover art from events in the finished video. Avoid invented anecdotes, copied descriptions, unsupplied lyrics and filler. If evidence is thin, keep the write-up brief and report gaps.

Check the official audio credits, relevant era, participating members and release track list. Link published companion videos in both directions when useful. Keep a standalone digital single distinct from an album. Preview the rendered body, source links and related cards on each affected watch page.

For an existing YAML record, rename the video file from `.yaml` or `.yml` to `.md`, keeping its ID. Wrap the existing YAML in `---` lines and write Markdown below the closing line. See [DRIP](../../../../src/content/videos/drip.md) for a complete example.

The watch page displays the body below the player and metadata. Use any order of paragraphs, links, lists and `##` headings. For user-supplied lyrics, put each line on its own line and leave a blank line between verses. The video title is already the page heading. Use YAML for metadata-only requests.

Use optional fields in the YAML metadata for reusable details. No HTML or layout classes are needed.

```yaml
genres: [K-pop, Hip-hop, EDM]
credits:
  - role: composition
    names: [AiRPLAY, Illjun, Sandra Wikström, G-DRAGON]
relatedVideos: [JkGHAcrbnF0]
audioUrl: https://www.youtube.com/watch?v=HkiaLCniIj8
```

Use role keys from `creditRoles` in `src/i18n/en.ts`. Related videos use unique published video IDs and cannot include the current video. Their titles, links and thumbnails come from the catalog.

## Share an album across videos

Create one YAML file per album in [albums/](../../../../src/content/albums/). See [DRIP](../../../../src/content/albums/drip.yaml). Give it an `id`, a `title` and an ordered `tracks` list. The description and official HTTPS URL are optional.

Each track needs a title. Add its published `videoId` when available. This single reference puts the album on the video page, highlights the current track and links other available videos. Leave the ID out for tracks without a video. A video can appear on multiple albums but only once per album. Album membership is independent of the video's era.

## Add and publish a video

1. Open the original upload and verify its title, publication date, and posting account. Check that the account belongs to BABYMONSTER, its agency, or an official media publisher. Find the publisher's file in `publishers/`, or add a publisher with a stable `id`, a `name`, and an `accounts` map. Use platform handles without `@` and bare HTTPS origins for `external`. Update this list only after manually verifying the account or site.
2. Use the following metadata as frontmatter in `src/content/videos/example-episode.md` and add the feature below it. Replace the example title, date, and source ID with the verified upload details.

   ```yaml
   id: example-episode
   title: Example Episode
   publishedAt: "2025-09-05"
   source:
     provider: youtube
     publisher: babymonster
     account: BABYMONSTER
     id: "REPLACE_ME_"
   categories: [behindTheScenes]
   status: draft
   ```

   Use the source fields below. Each source also requires `provider` and `publisher`. The schema rejects extra keys.

   | Provider | Additional fields |
   | --- | --- |
   | `youtube` | `account` and exactly one of `id` (11 characters) or `url` (watch, short link, Shorts, live or embed) |
   | `instagram` | `account` and `url` with a `/p/`, `/reel/` or `/tv/` path |
   | `tiktok` | `url` with an `/@handle/video/123` or `/@handle/photo/123` path |
   | `external` | Original HTTPS publication `url` on a registered origin |

   Add `members` and `era` only when verified, using IDs from their collections. The first video category supplies the card label, and all listed categories support browsing. Omit optional `durationSeconds` and `thumbnail` until confirmed.

   Use a thumbnail or still from the original publisher. The current images in [`public/thumbnails/`](../../../../public/thumbnails/) are WebP copies of the thumbnails from the YouTube uploads linked in each video record. Use a 16:9 image for cards and the featured carousel. Set `thumbnail` to the public path, such as `/thumbnails/example.webp`.

3. For an episode, find the series and check which episode numbers are already in use. To add a series, create a file in `src/content/series/` using this template.

   ```yaml
   id: example-series
   title: Example Series
   categories: [behindTheScenes]
   releaseStatus: ongoing
   status: draft
   ```

   Set `releaseStatus` to `ongoing` or `completed` according to the release schedule. Add all three fields to the video and use the actual positive season and episode numbers.

   ```yaml
   series: example-series
   season: 1
   episode: 1
   ```

4. Run `pnpm build` to validate the draft. When the video is ready, change its `status` to `published`. Publish its series too when the series metadata is ready. To feature the video in a manual row, add its ID at the desired position in the row's playlist. For example, append `- example-episode` under `videoIds` in [`selected-videos.yaml`](../../../../src/content/playlists/selected-videos.yaml). Playlists and manual homepage selections require published videos. Remove any manual, playlist, album and related-video references before returning a video to draft.
5. Run `pnpm build` and `pnpm preview`. Check the card in the selected row and in Search, open its original source, and test My List in an isolated browser session. YouTube entries have a local `/watch/<id>/` page. Other video providers link to the original publication. Every published video is available in the browse dialog. Search matches video card text and category labels without regard to case or accents. Check the series page and neighboring episodes for a published series. Search includes series cards and excludes photos and biographies.

## Add a photo post

Follow the same publisher and publication checks as for video. See [DRIP Visual Poster](../../../../src/content/photos/drip-visual-poster.yaml). Keep the original post URL, including for a gallery. Use `id`, `title`, `publishedAt`, `source` and `status`. Optional fields are `categories`, `members` and `era`. Omit video-only fields such as `thumbnail` and `durationSeconds`. The build validates photos even though there is no gallery page.

## Categories, biographies, and homepage order

To add a category, create a file in `src/content/categories/` with its stable key and navigation order.

```yaml
id: interview
order: 6
```

Map the key to a unique route in [catalogPaths](../../../../src/lib/catalog/routes.ts). Add the same key to `categories` and `videoTypes` in [`src/i18n/en.ts`](../../../../src/i18n/en.ts) for the navigation and card labels. Use the key in video records and filters.

Use this Markdown template for a member profile. A group profile also requires `debutedAt`. For an era, use YAML with `id`, `name`, `startedAt`, `status`, and `references`.

```markdown
---
id: example-member
name: Example Member
status: draft
references:
  - https://www.ygfamily.com/en/artists/babymonster/profile
---

Write the biography here using the official references.
```

In [`homepage/main.yaml`](../../../../src/content/homepage/main.yaml), `featured` uses `mode: videos` with ordered `videoIds` or `mode: playlist` with a playlist ID. Use an empty `videoIds` list to hide the carousel. The order of `sections` sets the row order. Each row needs a unique `key` with a matching label in `homepageSections` in `src/i18n/en.ts`. Rows support both manual modes and `mode: automatic` with `order: newest` or `order: oldest`. Automatic rows can also set `limit`, `excludeEditorialPicks`, and `filters` by category, member, or era. The build omits empty rows.

## Recover from a build error

Read the collection, file or ID, field, and reason in the build output. Correct the indicated value while preserving unrelated edits. For duplicate sources, open the original links and keep one record for the publication. Update playlist and homepage references before removing a duplicate video. Run `pnpm build` again and preview the successful output before publishing. Drafts are validated during the build as well.
