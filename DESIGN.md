---
name: CKSI Illustrated Editorial
source: components/cksi/site.css
colors:
  paper: '#faf8f3'
  ink: '#201e1b'
  muted: '#514f4c'
  red: '#c32433'
  sky: '#e1f1f6'
  line: '#cecac1'
  blue: '#205768'
  marine: '#153e4b'
  buff: '#fae9d6'
  mist: '#e5f0ed'
typography:
  display:
    fontFamily: DM Serif Display (CSS family name "DM")
    weight: '400'
    h1: clamp(52px, 5.53vw, 92px)
    h2: clamp(42px, 4.9vw, 79px)
    h3: clamp(28px, 2.5vw, 42px)
    lineHeight: '1.04'
    letterSpacing: -0.035em
  poster:
    fontFamily: Archivo (variable width 62–125%)
    use: large poster headlines (h1.poster) on selected pages
  body:
    fontFamily: Plus Jakarta Sans (CSS family name "Jakarta")
    size: 16px
    weight: '450–500'
    lineHeight: '1.55–1.65'
  eyebrow:
    fontFamily: Plus Jakarta Sans
    size: 13px
    weight: '700'
    color: red
spacing:
  gutter: 6%
  section: clamp(66px, 7vw, 116px)
  section-mobile: 55px
rounded:
  button: 99px
  photo: 4px
  portrait: 50%
motion:
  ease: cubic-bezier(.2, .76, .16, 1)
breakpoints:
  nav-collapse: 1000px
  tablet: 1080px
  mobile: 760px
---

# CKSI design system

The public site uses an illustrated editorial design. Each page pairs archive photographs of CKSI's outreach work with a small hand-drawn illustration that tells the visitor where they are. Pages read like a printed feature: large serif headlines, generous margins, numbered photo captions and one clear next step.

This file describes the public site. The admin area (`/admin/**`) keeps its Tailwind and shadcn styling; see [Admin styling](#admin-styling).

## Where the design lives

| Path | Role |
|---|---|
| [`components/cksi/site.css`](components/cksi/site.css) | The whole public stylesheet: tokens, reset, layout, components and per-page rules. Ported from the approved HTML prototype. |
| [`components/cksi/pages/`](components/cksi/pages) | One server component per designed page (homepage, about, donate, each gallery album and so on). |
| [`components/cksi/site-header.tsx`](components/cksi/site-header.tsx), [`site-footer.tsx`](components/cksi/site-footer.tsx) | Shell header (with skip link and navigation) and footer. Mounted by `app/layout.tsx`. |
| [`components/layout/main-layout.tsx`](components/layout/main-layout.tsx) | Wraps every non-admin route in `<div class="cksi-site" data-page="…">` and renders the shell. |
| [`components/cksi/route-map.ts`](components/cksi/route-map.ts) | Maps each pathname to its `data-page` key and `<main>` class. |
| [`components/cksi/site-effects.tsx`](components/cksi/site-effects.tsx) | All public interactivity: navigation, homepage hero rotation, gallery viewer, film playback, reveal effects. `SiteEffects` binds the shell; `PageEffects` binds page content. |
| [`components/cksi/designed-content.ts`](components/cksi/designed-content.ts) | Registry of the curated albums (`/gallery/albums/<key>`) and stories (`/blog/stories/<key>`). |
| [`components/cksi/article-layout.tsx`](components/cksi/article-layout.tsx), [`event-layout.tsx`](components/cksi/event-layout.tsx), [`album-card.tsx`](components/cksi/album-card.tsx), [`story-feature.tsx`](components/cksi/story-feature.tsx) | Templates that render database blog posts and gallery events in the new design. |
| [`components/cksi/icons.tsx`](components/cksi/icons.tsx) | Inline Lucide SVG icons used by the shell and pages. |
| [`public/cksi/`](public/cksi) | Self-hosted fonts, illustrations, archive photographs and short films. |

`design-review/` and `design-review-v2/` hold the original prototype and review notes. They are git-ignored and must stay out of the repository; `design-review/Media-selection.csv` contains private Drive links.

## How the stylesheet is scoped

- Every rule is prefixed with `.cksi-site:not(#cksi-scope)`. The id selector raises specificity so prototype rules always beat Tailwind preflight, Tailwind utilities and `app/globals.css`.
- Inside `.cksi-site`, a reset returns plain elements to browser defaults. **Tailwind classes therefore have no visible effect on public pages.** Style public markup with the class names defined in `site.css`.
- Page-specific rules use `[data-page=<key>]`, where `<key>` comes from `route-map.ts`. Inner pages also get `<main class="inside">`.
- To host an existing Tailwind component inside a public page, wrap it in `<LegacySlot>` from [`legacy-slot.tsx`](components/cksi/legacy-slot.tsx). That subtree opts out of the reset. The directory page uses it for the newsletter form; prefer restyling a component over adding new slots.

## Colour

Tokens are CSS custom properties declared on `.cksi-site`. Use `var(--token)` in `site.css`; do not hard-code hex values.

| Token | Value | Use |
|---|---|---|
| `--paper` | `#faf8f3` | Page background. Warm off-white; never pure white for page sections. |
| `--ink` | `#201e1b` | Headlines and body text. |
| `--muted` | `#514f4c` | Secondary text, captions, metadata. |
| `--red` | `#c32433` | Primary buttons, eyebrows, the portrait outline, small accents. Never a large section fill. |
| `--sky` | `#e1f1f6` | Calm panels (`.sky`), form panels such as the donation controls. |
| `--blue` | `#205768` | Links and secondary emphasis. |
| `--marine` | `#153e4b` | Deep teal sections (for example the Red Umbrella Walk album) and the selected state in form controls. |
| `--buff` | `#fae9d6` | Warm note panels. |
| `--mist` | `#e5f0ed` | Soft green note panels. |
| `--line` | `#cecac1` | Hairlines and borders (`--hair` is `1px solid var(--line)`). |

Story sections set a `--note` colour for their caption cards (`.journal`, `.signs`, `.square`, `.classroom`, `.canopy`, `.parade`).

Rules from the design review:

- Red always means "continue" or "act". Use it for the primary button on a page, not for decoration.
- Dark teal marks the current selection in interactive controls.
- Keep all interactive controls of one task inside one sky-blue panel.

## Typography

Fonts are self-hosted from `public/cksi/*.woff2` through `@font-face` in `site.css`. Do not add Google Fonts links or `@import`.

- **DM Serif Display**, weight 400, for `h1`, `h2`, `h3` and blockquotes. Tight tracking (−0.035em), line height about 1.04, `text-wrap: balance`. Never bold a serif headline.
- **Plus Jakarta Sans** for everything else: body copy, buttons, labels, captions.
- **Archivo** only for poster headlines (`h1.poster`), where its variable width carries a campaign feel.
- **Eyebrows** (`.eyebrow`) sit directly above a headline: Jakarta 13px, weight 700, red, sentence case. They name the section or page ("Our work", "Event gallery").

Heading sizes scale with the viewport through `clamp()`; do not set fixed pixel sizes on headings in page markup.

## Layout and spacing

- Side margins use `--gutter` (6% of the viewport width).
- Vertical rhythm between sections uses `--space`: `clamp(66px, 7vw, 116px)` on desktop, 55px at 760px and below. Inner pages also use `--rhythm`.
- Main breakpoints: the navigation collapses to the menu button at 1000px; layouts reflow at 1080px and stack at 760px. A few pages add small-phone rules down to 345px.
- Layouts are often asymmetric: a focused portrait beside a short introduction, then wider frames as the story moves outward. Each page has its own composition rather than a shared template.

## Imagery

- **Archive photographs** (`public/cksi/archive-*.jpg`, with `medium-*` and `thumb-*` sizes) come from CKSI's own events. Render them with `<img class="archive">` and always set `width`, `height` and meaningful `alt` text. The public pages use plain `<img>` elements because image optimisation is disabled (`images.unoptimized` in `next.config.mjs`).
- **Sequencing:** an album or story opens on one person or a small moment, then widens to the room, street or audience.
- **Portraits:** board portraits use a shared circular crop with a fine outline. The homepage portrait carries a red outline, which inner pages repeat for featured people.
- **Illustrations:** eight SVGs in `public/cksi/` (umbrella, megaphone, placard, radio, letter, testing, counselling, families). Use one per page or section as a wayfinding mark, not as decoration around every block.
- **Films:** four short silent clips (`tent`, `classroom`, `debate`, `placards`). They play only on request and each needs a written description.
- **Consent:** do not label people pictured as patients or volunteers. Confirm releases before publishing photographs of children or clinical settings.

## Components

| Class | Pattern |
|---|---|
| `.btn` | Primary pill button: red background, white text, 99px radius, minimum height 56px. One per task. |
| `.textlink` | Secondary action: bold 15px text with an arrow icon, minimum height 48px. |
| `.eyebrow` | Section label above a headline. |
| `.sky` | Sky-blue panel for calm or interactive sections. |
| `.archive`, `.photo`, `.shot`, `.frame-shot` | Photograph frames inside pages and albums. |
| `.viewer`, `.filmstrip`, `.open-viewer`, `.grid-toggle` | Album photo viewer: thumbnails, arrow keys, swipe, Escape to close. Behaviour lives in `site-effects.tsx`. |
| `.album-ref`, `.album-item` | Album covers and links in the gallery index. |
| `.chapter`, `.chapter-name`, `.contents-link` | Long-page chapter navigation. |
| `.notice`, `.pair-fields`, `.privacy`, `.done` | Form layout and states used by the contact, partnership, volunteer and donation forms. Error messages reuse `.notice` with `role="alert"`. |

## Interactivity

- Designed pages are server components. Behaviour that the prototype handled with plain JavaScript lives in `site-effects.tsx` and binds to the rendered markup on each route change. Add new behaviour there and tear down listeners through the provided `AbortSignal`.
- Real forms are client components in `components/contact`, `components/partnerships`, `components/volunteer` and `components/donate`. Pages receive them through a `formSlot` prop, for example `<ContactPage formSlot={<ContactForm />} />`. The forms use the `site.css` class names, not Tailwind.
- Honour `prefers-reduced-motion`: the homepage hero starts paused and rotation stops when the visitor takes control.
- Every page keeps the skip link (`<a href="#main" class="skip">`), visible focus states and labelled icon buttons.

## Adding or changing a public page

1. Add or edit the page component in `components/cksi/pages/<name>.tsx`. Use semantic markup and `site.css` classes.
2. Register the route in `components/cksi/route-map.ts` with its `data-page` key and `mainClass` (`"inside"` for inner pages).
3. Create the App Router file under `app/` that renders the page component and sets metadata. Use `publicPageMetadata()` from [`lib/public-seo.ts`](lib/public-seo.ts) when the route belongs in `PUBLIC_PAGES` (which also feeds the sitemap).
4. Put page-specific CSS in `site.css` under `.cksi-site:not(#cksi-scope)[data-page=<key>]`.
5. Check the page at 375, 768, 1024 and 1440px, with reduced motion on, and with keyboard only.

A new curated album or story goes in `designed-content.ts`, which drives `/gallery/albums/[key]` and `/blog/stories/[key]`. Database gallery events and blog posts render automatically through `EventLayout` and `ArticleLayout`.

## Admin styling

The admin area is outside `.cksi-site`, so the public stylesheet does not reach it. It uses:

- Tailwind with the `cksi` colour tokens in [`tailwind.config.ts`](tailwind.config.ts) and the shadcn CSS variables in [`app/globals.css`](app/globals.css).
- shadcn/Radix primitives from [`components/ui/`](components/ui).
- DM Serif Display and Plus Jakarta Sans loaded through `next/font` in `app/layout.tsx`.

Keep admin changes in that system. Do not copy admin Tailwind patterns into public pages.

## Hard rules

- Public pages: style with `site.css` classes and tokens. No Tailwind utilities, no inline styles, no hard-coded hex colours.
- No `backdrop-filter`, blur or glassmorphism. They are too costly on the mid-range Android phones most visitors use.
- Red is never a large background fill.
- Serif headlines stay at weight 400.
- Fonts load from `public/cksi/` only.
- Every image has `width`, `height` and `alt`. Every film has a text description and never autoplays with sound.
- `"use client"` only for components that need state, effects, event handlers or browser APIs.
- Before publishing, confirm the organisation's official name, team titles, service details, reported figures and image permissions.
