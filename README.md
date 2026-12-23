# royxuhan.github.io

Roy's personal site
hosted on GitHub Pages at https://royxuhan.github.io

## Structure

```
index.html              About, gallery, contact
404.html                Themed not-found page
favicon.svg             RX monogram
assets/
  apple-touch-icon.png  iOS home-screen icon
  fonts/                Self-hosted Fraunces (roman + italic) and Inter,
                        subset to Latin and trimmed to the weights in use
  css/style.css         All styles (design tokens, layout, animations)
  js/main.js            All behavior (ink hero, letter weave, masonry +
                        filters, grid/list views, paper tint, scroll-spy,
                        lightbox with per-piece links, reveals)
  img/
    og.jpg              Social share card (1200x630)
    profile.jpg         Portrait master
    portrait-*.webp     Generated: the portrait set into a painted sea
    wash.svg            Ragged watercolour mask used for the reveal
    art/
      full/1..15.jpg    Master scans (source for the WebP files)
      web/              Generated WebP: {id}-400, -640, -1200, -full
tools/
  build-images.mjs      Regenerates the WebP files and prints size + tone per piece
  paint-portrait.mjs    Regenerates portrait-*.webp from profile.jpg
```

## Adding or updating artwork

1. Drop the scan into `assets/img/art/full/` as `{id}.jpg`.
2. Run `npm i --no-save sharp && node tools/build-images.mjs`. It writes the
   WebP files and prints each piece's dimensions and tone (the colour the
   paper is tinted with when that piece is on screen).
3. Copy an existing `<li class="gallery__item">` in `index.html` and update the
   paths, `width`/`height`, `data-tone`, `data-tags` (used by the medium
   filters: `graphite`, `charcoal`, `ink`, `watercolor`, `pencil`, `oil`),
   alt text, and caption. Add `gallery__item--wide` to the `<li>` for a
   panorama that should span the full width of the grid.

## Years

Each caption's year lives in `<span class="art__y">2016</span>` and shows in
both the gallery and the lightbox. Leave it empty to hide it.

When you add or remove a piece, update the "See all 15 pieces" link in the hero.

## Changing the portrait

Replace `assets/img/profile.jpg` with a square photo, then run
`npm i --no-save sharp && node tools/paint-portrait.mjs`. The script extends the
photo's left and right edges as painted strokes and is tuned to the current
picture (horizon height, clear water on both sides), so a different kind of
photo needs the constants near the top adjusted. `og.jpg` also shows the portrait.

## Local preview

```
python3 -m http.server 8000
# open http://localhost:8000
```
