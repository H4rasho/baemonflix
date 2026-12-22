# BAEMONFLIX

BAEMONFLIX is an unofficial BABYMONSTER fan site prototype. Browse videos by category, search by title, or save favorites to My List. Your list stays in your browser.

## Local development

```sh
pnpm install
pnpm dev
```

Run `pnpm build` to generate the static site in `dist/`. Open `dist/index.html` directly in Chrome or run `pnpm preview` to serve it locally.

## Language

English (`en`) is the default and currently the only supported language. UI text and accessibility labels live in `src/i18n/en.ts`. Category filters use stable keys so translations can change without affecting how videos are grouped.

## Project structure

- `src/components/ui/` contains the shadcn/ui Button and Input components adapted for Astro. The site uses a native HTML dialog and does not require React.
- `src/styles/global.css` defines the color palette and responsive styles with Tailwind CSS 4.
- `src/lib/demo.ts` contains sample videos linked to YouTube. Durations are illustrative, and the order does not reflect actual viewing figures.
- `public/demo/` contains the generated poster, title artwork, and thumbnails used to test the design. These are not official assets.

Before publishing, replace the demo artwork and verify the video metadata.
