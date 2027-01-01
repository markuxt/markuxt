# Markuxt

<div align="center">
  <img src="https://raw.githubusercontent.com/markuxt/markuxt/main/src/public/images/logo.png" alt="Markuxt" width="360" />
  <!-- <h1>Markuxt</h1> -->
</div>

A Markdown-first academic portal framework for laboratories, research groups, and knowledge communities, powered by [Nuxt 4](https://nuxt.com/).

Markuxt provides a complete theme layer — layouts, pages, components, content transformers, and i18n — so that consuming sites only need to provide **content** and **configuration**.

## Features

- **Markdown-driven content** — Pages, members, publications, projects, positions, and news are all authored in Markdown with YAML frontmatter.
- **Configurable navigation** — Define which pages appear in the header, footer, and route guard via a single `navigation` array in `appConfig`.
- **Configurable member categories** — Define the member groups (e.g. Faculty / Students / Alumni) in `appConfig`; authors reference them from each member's `category:` frontmatter.
- **Pagination** — Give any section listing a page size in `appConfig` and it is served from a build-time JSON index: the page payload carries one page of cards, not every document.
- **Internationalization** — Built-in i18n support via `@nuxtjs/i18n`. Consuming sites provide their own locale files.
- **Design system** — CSS custom properties for colors, spacing, typography, and more. Easy to override.
- **Content transformers** — Binary assets (images, videos) placed next to Markdown files are automatically synced to `public/` for static serving.
- **Mermaid diagrams** — First-class support with proper font loading and overflow handling.
- **LaTeX / KaTeX** — Math rendering via `remark-math` + `rehype-katex`.
- **404 page** — Custom error page with header and footer preserved.
- **Dark / Light mode** — Built-in toggle button in the header. Defaults to the OS preference; the user's choice is persisted to `localStorage`.

## Theme Templates

Markuxt defaults to the **Seaside** theme (ocean blue/teal palette). Three additional themes are available as separate template repositories — each extends markuxt and applies its own CSS color overrides:

| Theme       | Palette                 | Demo                                                                                             |
|-------------|-------------------------|--------------------------------------------------------------------------------------------------|
| **Seaside** | Ocean blue / teal       | [markuxt.github.io/markuxt-template-seaside](https://markuxt.github.io/markuxt-template-seaside) |
| **Forest**  | Nature green            | [markuxt.github.io/markuxt-template-forest](https://markuxt.github.io/markuxt-template-forest)   |
| **Sunset**  | Warm amber / terracotta | [markuxt.github.io/markuxt-template-sunset](https://markuxt.github.io/markuxt-template-sunset)   |
| **Slate**   | Cool gray / steel blue  | [markuxt.github.io/markuxt-template-slate](https://markuxt.github.io/markuxt-template-slate)     |

To start a new site with a specific theme, clone the corresponding template repo and follow its README. The theme is applied entirely through CSS custom properties in `styles/_theme.css` — no build-time configuration needed.

## Showcase

Sites built with Markuxt — each is a Nuxt 4 project that extends `@markuxt/markuxt` and adds its own content, configuration and token overrides.

| Site | Focus | Source |
|------|-------|--------|
| [Control System Lab](https://csl.unnc.space) (UNNC) | Control systems, robotics, aerospace | [csl-unnc/csl-unnc.github.io](https://github.com/csl-unnc/csl-unnc.github.io) |
| [Digital Port Technologies Lab](https://trent105.unnc.space) (UNNC) | AI, optimisation, digital twin, intelligent ports | [trent105-unnc/trent105-unnc.github.io](https://github.com/trent105-unnc/trent105-unnc.github.io) |

## Architecture

```bash
markuxt/
├── nuxt.config.ts            # Layer configuration (modules, hooks, vite, etc.)
├── app.config.d.ts           # TypeScript declarations for markuxt AppConfig
├── src/
│   ├── assets/main.css       # Design system & global styles
│   ├── components/           # Vue components (AppHeader, AppFooter, Hero, etc.)
│   ├── composables/          # Shared composables
│   ├── content-transformers/ # Custom Nuxt Content transformers
│   ├── error.vue             # Custom 404 error page (rendered inside the layout)
│   ├── layouts/default.vue   # Default layout with header + footer
│   ├── modules/              # Layer modules (locale auto-detection, prerender routes, head)
│   ├── pages/                # All page routes
│   │   ├── index.vue         # Homepage
│   │   ├── members/          # Members listing & detail pages
│   │   ├── news/             # News listing & detail pages
│   │   ├── positions/        # Open positions
│   │   ├── projects/         # Projects listing & detail pages
│   │   └── publications/     # Publications listing & detail pages
│   ├── plugins/              # Nuxt plugins (incl. the navigation guard)
│   ├── utils/                # Shared helpers (section list, date parsing)
│   └── server/plugins/       # Server-side Nitro plugins
└── package.json
```

## Configuration Reference

Consuming sites configure Markuxt through `appConfig.markuxt` in their `nuxt.config.ts`. Declare it there, not in `app.config.ts`: `navigation` and `fonts` are read at build time (route guarding, prerendering, the font links), and Nuxt only merges `app.config.ts` values at runtime.

```ts
export default defineNuxtConfig({
  appConfig: {
    markuxt: {
      // Load the default Fraunces + DM Sans web fonts from Google Fonts.
      // Set to false when overriding --font-display / --font-body with your
      // own (self-hosted) faces — the stylesheet is then not linked at all.
      fonts: true,

      // Logo image path
      logo: {
        src: '/images/logo.png',
      },

      // Navigation items — controls header nav, footer quick links,
      // and route guarding. Pages NOT listed here will return 404.
      navigation: [
        { to: '/', labelKey: 'nav.home' },
        { to: '/members', labelKey: 'nav.members' },
        { to: '/publications', labelKey: 'nav.publications' },
        { to: '/projects', labelKey: 'nav.projects' },
        { to: '/positions', labelKey: 'nav.positions' },
        { to: '/news', labelKey: 'nav.news' },
      ],

      // Contact information shown in footer
      contact: {
        email: 'lab@example.edu',
        externalUrl: 'https://www.example.edu',
        externalLabelKey: 'footer.universityLink', // i18n key
      },

      // Homepage carousel
      carousel: {
        fallbackImage: '/images/logo.png',
        images: [
          { src: '/images/photo1.jpg', alt: 'Lab', caption: 'Our Lab' },
        ],
      },

      // Research areas on homepage — `icon` references a globally
      // registered Vue component name (see Icons section below)
      researchAreas: [
        { icon: 'IconSearch', titleKey: 'research.aerospace', descKey: 'research.aerospaceDesc' },
      ],

      // Member categories — `key` is referenced from each member's
      // `category:` frontmatter; `labelKey` is an i18n key. Array order is
      // the display / filter / sort order. `groupByRole: true` splits a
      // category into role sub-sections. No built-in defaults — declare
      // your own.
      members: {
        categories: [
          { key: 'staff', labelKey: 'members.staff' },
          { key: 'research-assistants', labelKey: 'members.researchAssistants', groupByRole: true },
        ],
      },

      // Page sizes of the section listings (see Pagination below). A section
      // that is not listed shows everything on one page.
      pagination: {
        publications: 20,
        news: 10,
        projects: 12,
        positions: 20,
        members: 30,
      },
    },
  },
})
```

### Navigation Guard

Pages defined in `navigation` are accessible. Any markuxt section page (`/members`, `/publications`, `/projects`, `/positions`, `/news`) that is **not** listed returns a 404 and is left out of the static build (`nuxt generate` neither emits it nor logs an error for it). The home page (`/`) is always accessible.

### Pagination

By default every listing puts all of its items on one page, and the whole section — Markdown bodies included — travels in that page's payload. On a site with hundreds of publications that is the heaviest page there is. `pagination` switches a section to a build-time index instead:

- `nuxt generate` writes one static JSON file per page and locale — `/api/markuxt/<section>/pages/<n>.<locale>.json` (members per category: `/api/markuxt/members/pages/<category>/<n>.<locale>.json`) — holding that page's items with **frontmatter only**, plus `total`, `totalPages`, `perPage`. `pages/index.<locale>.json` carries just the counts. Only sections that are both listed in `navigation` and given a page size are written. Because a paged listing links only the page it shows, the build also hands every item's detail route to the crawler, so no detail page is lost.
- The listing page fetches the page it shows: page 1 ships in the prerendered payload, any other page — or a language switch — is one small request. The current page is mirrored into `?page=` so a page can be linked to; out-of-range values fall back to the last page.
- The pager (`Pagination.vue`) renders only when a listing has more than one page. Its labels are the site's `pagination.*` i18n keys (`previous`, `next`, `pageLabel`, `ariaLabel`, `gotoPage`; `{page}` / `{total}` placeholders) with an English fallback when a locale file predates them. Changing the page scrolls back to the top of the listing (the `.listing-top` anchor each listing page renders above its list) and moves keyboard focus there.

Ordering is the same as the one-page listing: News newest first (dated items only), Publications by year then title, Members by the canonical member sort, Projects and Positions in content order. For Projects the status filter narrows the current page and returns to page 1 when changed; for Members each category is paged on its own route. A site that wants the full list back removes the section from `pagination`.

### Member Categories

The groups on the Members page are configurable via `members.categories`. Each entry's `key` matches the `category:` field in a member's Markdown frontmatter, and `labelKey` is resolved against the consuming site's i18n files. The array order is the display, filter, and sort order; a filter bar appears automatically when there are 2+ categories, plus an **All** option. There are **no built-in defaults** — every consuming site declares its own categories. With none configured, the Members page simply lists everyone (no filter bar).

**Category routes** — every category gets its own URL: `/members/<key>` (plus `/members/all`). The filter bar entries are links, so visitors can share or bookmark a direct link to a category. `/members` itself redirects to the **first** category in the list; on static hosting the redirect is prerendered as a meta-refresh page. Category routes are registered for prerendering automatically.

**Role sub-sections** — set `groupByRole: true` on a category to split its listing into sub-sections headed by each member's `role:` frontmatter value (e.g. "Senior Research Assistant" vs "Research Assistant"). Sections are ordered by the canonical member sort (`order` field): a section sits where its lowest-`order` member falls. Members without a `role` always form the final, unheaded section.

## Icons

Markuxt does **not** bundle any icon library. The consuming site is responsible for registering Vue components globally and referencing them by name in configuration.

Example using `@icon-park/vue-next`:

**`plugins/icons.ts`** (project root, outside `src/` to avoid Content scanning):

```ts
import Search from '@icon-park/vue-next/es/icons/Search'
import Robot from '@icon-puxt/vue-next/es/icons/Robot'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.component('IconSearch', Search)
  nuxtApp.vueApp.component('IconRobot', Robot)
})
```

**`nuxt.config.ts`**:

```ts
export default defineNuxtConfig({
  plugins: ['~~/plugins/icons.ts'],
  appConfig: {
    markuxt: {
      researchAreas: [
        { icon: 'IconSearch', titleKey: 'research.search', descKey: 'research.searchDesc' },
      ],
    },
  },
})
```

## i18n

Markuxt expects consuming sites to provide translation files. Translation keys used by Markuxt's components (e.g. `nav.home`, `footer.brand`, `members.staff`) must be present in the site's locale JSON files.

## Content Structure

Markuxt uses `@nuxt/content` v2. The consuming site configures the content source directory:

```ts
content: {
  sources: {
    content: {
      driver: 'fs',
      base: resolve(process.cwd(), 'src'),
    },
  },
},
```

Expected content directories under the base:

| Path            | Content Type                    |
|-----------------|---------------------------------|
| `members/`      | Member profiles (Markdown)      |
| `news/`         | News articles (Markdown)        |
| `publications/` | Publication entries (Markdown)  |
| `projects/`     | Project descriptions (Markdown) |
| `positions/`    | Open positions (Markdown)       |

Binary assets (images, videos) placed alongside Markdown files are automatically synced to `public/_markuxt/` during build.

## Upgrading from 0.1.x (Nuxt 3)

0.2.0+ runs on Nuxt 4; `@nuxt/content` stays on v2. In the consuming site:

1. Bump `nuxt` to `^4.7.0` and `@markuxt/markuxt` to `^0.2.0`, then reinstall. Do not pin Nuxt 4.6.x: on it, detail pages do not re-merge locale variants after a language switch.
2. Use Node.js `^22.22.3 || ^24.15.0 || >=26.0.0` (Nuxt 4.7's requirement).
3. The layer now sets `serverDir` to `src/server` and `dir.public` to `src/public` for the whole app, so `src/public` (site images and the synced `/_markuxt/*`) is served without extra config — a `nitro.publicAssets` entry pointing at it can be removed. A site that adds a root-level `server/` directory must set `serverDir` itself.

## License

[Apache-2.0](LICENSE)
