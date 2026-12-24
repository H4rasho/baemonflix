# BAEMONFLIX

BAEMONFLIX is an unofficial BABYMONSTER fan site. Browse official videos and series, search the catalog, or save favorites to My List. Your list stays in your browser.

## Local development

```sh
pnpm install
pnpm dev
```

Run `pnpm build` to validate the catalog and generate the static site in `dist/`. Run `pnpm preview` to review that build locally.

## Add content

Use the [BAEMONFLIX content skill](.agents/skills/baemonflix-add-content/SKILL.md) in Codex with the original publication URL.

```text
$baemonflix-add-content Add <URL> to the catalog.
```

The skill checks the publisher and existing entries, classifies the content, and validates the catalog. Ask for a draft to keep the entry out of the published site.

For manual edits, see the [catalog guide](.agents/skills/baemonflix-add-content/references/catalog.md) and [collection schemas](src/content.config.ts).
