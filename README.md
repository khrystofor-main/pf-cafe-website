# PF Café — scroll-driven website

**Live:** <https://khrystofor-main.github.io/pf-cafe-website/>

Mobile-first, scroll-animated one-page site for **PF Café**, Dominikánské nám. 685/1A, Brno.
Czech is the primary language with an EN toggle. Built with vanilla HTML/CSS/JS — no build step.

## Structure

```
site/
  index.html      # markup + i18n hooks
  styles.css      # design system + scroll-driven animations (CSS scroll-timeline)
  app.js          # language toggle, word-splitting, count-up, IntersectionObserver fallbacks
  assets/img/     # optimized WebP (1200 / 640 px) generated from photos/demo
photos/demo/       # original source photos (Unsplash)
cafe info/         # source data (pf-cafe.json)
```

## Preview locally

Any static server works, e.g.:

```
npx --yes http-server site -p 4173 -c-1
```

Then open <http://localhost:4173>. Add `?motion=force` to preview animations even when the
OS has "reduce motion" enabled.

## Animations

Driven entirely by `app.js` so phone and desktop behave identically, with no
reliance on native CSS scroll-driven animation support (which is missing on many
mobile browsers):

- **Scrub** — `app.js` writes `--hp` (hero) and `--gp` (gallery) from the scroll
  position each frame (`requestAnimationFrame`); CSS maps them to transforms.
- **Reveal** — an `IntersectionObserver` adds `.is-in` as elements enter view;
  CSS transitions do the motion (word-by-word headings, story pour, side-in
  cards, sequenced contact details).
- Everything animated is gated behind `html.anim`, which `app.js` adds only when
  motion is allowed. Without JS or with `prefers-reduced-motion`, the page is
  fully visible and static, and the gallery becomes a swipeable strip.
- Test overrides: `?motion=force` animates even under OS reduce-motion;
  `?motion=off` forces the static baseline.

## Deployment

GitHub Pages serves the `gh-pages` branch, which mirrors the `site/` folder.
After merging changes to `main`, republish with:

```
git subtree push --prefix site origin gh-pages
```

(The gh CLI token lacks the `workflow` scope, so an Actions-based deploy isn't
set up; the subtree push is the whole deploy.)

## Notes

- Story copy is placeholder text for the demo — review/replace before going live.
- Rating (4,7★ / 518) is the real Google aggregate; no testimonials are invented.
