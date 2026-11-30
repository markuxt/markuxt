// https://nuxt.com/docs/api/configuration/nuxt-config
import { readdirSync, mkdirSync, existsSync, copyFileSync, rmSync } from 'fs'
import { join, parse, extname, relative, resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { generateLqipManifest } from './src/build/generate-lqip'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// `nuxt generate` / `nuxt build` run at THIS repo's root build the bare layer:
// no site config, content or translations, so every page shows raw i18n keys.
// Build tools land here when they bypass `pnpm generate` (which delegates to
// the demo) — refuse loudly instead of shipping a placeholder site. Never
// fires for consuming sites: their working directory is never this package.
const cliCommand = process.argv.slice(2).find((arg) => !arg.startsWith('-'));
if (process.cwd() === __dirname && (cliCommand === 'generate' || cliCommand === 'build')) {
  throw new Error(
    '[Markuxt] Building the bare layer only yields a placeholder site. ' +
    'Build the demo instead: `pnpm --filter ./demo generate` (output: demo/.output/public).'
  );
}

// Site root directory — content, assets, i18n live here.
// Override via MARKUXT_ROOT_DIR env var; defaults to 'src/'.
const ROOT_DIR = process.env.MARKUXT_ROOT_DIR || 'src/'

// Public base URL the site is served from. Defaults to '/' (root) when unset —
// e.g. EdgeOne, local dev, or a user/org *.github.io root site. Set
// NUXT_PUBLIC_BASE_URL to '/<repo>/' for project Pages (the GitHub Actions
// deploy workflow computes this). Nuxt requires app.baseURL/nitro.baseURL to
// start AND end with '/', so a raw value like "markuxt" is normalized to
// "/markuxt/".
const PUBLIC_BASE_URL = (() => {
  const raw = (process.env.NUXT_PUBLIC_BASE_URL || '/').trim()
  if (!raw || raw === '/') return '/'
  return '/' + raw.replace(/^\/+/, '').replace(/\/+$/, '') + '/'
})()

/**
 * Sync media/binary assets (images, video, audio, documents) from rootDir to
 * rootDir/public/_markuxt/. This lets authors place assets next to their
 * markdown files while still serving them as static files at build time
 * (Nuxt Content v2 ignores binary files).
 *
 * Source:  src/members/staff/salman-ijaz.webp
 * Target:  src/public/_markuxt/members/staff/salman-ijaz.webp
 * URL:     /_markuxt/members/staff/salman-ijaz.webp
 *
 * Uses an ALLOWLIST of asset extensions (not a blocklist of doc extensions).
 * A blocklist would also copy source code (.ts/.vue/.css/...) — when this runs
 * on the layer's own src/ during `nuxt prepare`, that would leak the layer's
 * app code into src/public/_markuxt/ (published via the `files` field and served
 * as static assets to consumers). The allowlist ensures only real assets sync.
 */
function syncContentAssets(rootDir: string) {
  const assetExtensions = new Set([
    // images
    '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.bmp', '.ico', '.svg', '.tiff',
    // video
    '.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v', '.wmv',
    // audio
    '.mp3', '.ogg', '.wav', '.flac', '.m4a', '.aac',
    // documents / archives
    '.pdf', '.zip', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  ])
  // Directories to skip (output dir, non-content dirs)
  const skipDirs = new Set(['public', 'i18n'])
  const targetDir = join(rootDir, 'public', '_markuxt')

  // Clean previous output so stale files don't linger
  if (existsSync(targetDir)) {
    rmSync(targetDir, { recursive: true, force: true })
  }

  let copiedCount = 0

  function walk(dir: string) {
    if (!existsSync(dir)) return
    const entries = readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) {
          walk(fullPath)
        }
      } else if (entry.isFile()) {
        const ext = extname(entry.name).toLowerCase()
        if (assetExtensions.has(ext)) {
          const rel = relative(rootDir, fullPath)
          const destPath = join(targetDir, rel)
          const destDir = parse(destPath).dir
          if (!existsSync(destDir)) {
            mkdirSync(destDir, { recursive: true })
          }
          copyFileSync(fullPath, destPath)
          copiedCount++
        }
      }
    }
  }

  walk(rootDir)
  console.log(`[Markuxt] Synced ${copiedCount} asset(s) → public/_markuxt/`)
}

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },

  // Source directory
  srcDir: 'src/',

  // Nuxt 4 resolves `server/`, `public/`, `modules/` and `shared/` from the
  // project ROOT instead of srcDir (Nuxt 3 used <srcDir>/<dir>). This layer
  // keeps them under src/, so both are pinned here — without it the build
  // still succeeds but src/server (nitro plugins: locale variants, github /
  // link cards) and src/public (default logo) are silently dropped.
  // These are app-level settings, so they carry over to the consuming site:
  // its src/public (where synced content assets land) becomes its public dir,
  // and a site that adds a root-level server/ must set `serverDir` itself.
  serverDir: 'src/server',
  dir: { public: 'src/public' },

  // Nuxt Content module + i18n.
  // The local markuxt-i18n-locales module auto-detects locales from the
  // consumer's src/i18n/*.json and registers them via i18n:registerModule, so
  // consumers don't need to declare locales/langDir themselves.
  //
  // Nuxt does NOT auto-discover modules under src/modules/, so the module
  // must be listed in `modules` with a resolvable reference. We alias the
  // file to its bare name so the array reads cleanly; module resolution goes
  // through nuxt.options.alias (kit's _resolvePathGranularly).
  modules: ['@nuxt/content', 'markuxt-i18n-locales', 'markuxt-member-routes', '@nuxtjs/i18n'],

  alias: {
    'markuxt-i18n-locales': resolve(__dirname, 'src/modules/markuxt-i18n-locales.ts'),
    'markuxt-member-routes': resolve(__dirname, 'src/modules/markuxt-member-routes.ts'),
  },

  // i18n — the layer sets strategy + defaults ONLY. Locales are auto-detected
  // and registered by the markuxt-i18n-locales module (from the consumer's
  // src/i18n/*.json), so neither this layer nor consumers declare `locales` or
  // `langDir`. (@nuxtjs/i18n v10 resolves each layer's locale files against
  // that layer's own rootDir; this layer ships none, so declaring locales here
  // would ENOENT under markuxt/locales/. The module sidesteps this by
  // registering with an absolute langDir via i18n:registerModule.)
  // defaultLocale can be set:
  //   1. In the consumer's nuxt.config:   i18n: { defaultLocale: 'zh' }
  //   2. Via env var:                     MARKUXT_DEFAULT_LOCALE=zh
  //   3. Falls back to 'en' if neither is set.
  i18n: {
    // The generated i18n types narrow this to the site's literal locale codes,
    // which a generic layer cannot know up front — hence the cast.
    defaultLocale: (process.env.MARKUXT_DEFAULT_LOCALE || 'en') as never,
    strategy: 'no_prefix',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_locale',
      redirectOn: 'root',
    },
    // Preserve SSR-detected locale through hydration.
    experimental: {
      nitroContextDetection: true,
    },
  },

  // Build-time hooks
  hooks: {
    'build:before': async () => {
      const cwd = process.cwd();
      const rootDir = join(cwd, ROOT_DIR);

      // Sync assets to public/_markuxt/
      syncContentAssets(rootDir);

      // Generate blurred LQIP thumbnails + dimensions for every raster
      // image under public/ → public/_markuxt/lqip.json (used by
      // <ProgressiveImage> / useLqip()). Runs after sync so content
      // images (copied above) are included.
      await generateLqipManifest(rootDir);
    },

    // Nuxt 4.7.0 still passes Vite 7's `css.devSourcemap` (off for the client,
    // on for the server), which Vite 8 renamed to `dev.sourcemap.css` and
    // flags as deprecated on every build. Forward the value under the new
    // key and drop the old one; a no-op once Nuxt stops setting it.
    'vite:extendConfig': (config) => {
      const cssDevSourcemap = config.css?.devSourcemap;
      if (cssDevSourcemap === undefined) return;

      if (config.css) config.css.devSourcemap = undefined;
      if (cssDevSourcemap) {
        const previous = config.dev?.sourcemap;
        const js = previous === false ? { js: false } : { js: true, ...(typeof previous === 'object' ? previous : {}) };
        Object.assign(config, { dev: { ...config.dev, sourcemap: { ...js, css: true } } });
      }
    },
  },

  app: {
    head: {
      meta: [{ charset: 'utf-8' }, { name: 'viewport', content: 'width=device-width, initial-scale=1' }],
      link: [
        { rel: 'icon', type: 'image/png', href: '/images/logo.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Fraunces:ital,opsz,wght@0,9..144,100;0,9..144,200;0,9..144,300;0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;0,9..144,800;0,9..144,900;1,9..144,100;1,9..144,200;1,9..144,300;1,9..144,400;1,9..144,500;1,9..144,600;1,9..144,700;1,9..144,800;1,9..144,900&display=swap' },
      ],
      script: [
        // Mark <html> as JS-enabled before first paint. <ProgressiveImage>
        // gates its blur-up fade-in on `.js` so that without JS the real
        // image still shows (opacity defaults to 1).
        {
          innerHTML: 'document.documentElement.classList.add("js")',
        },
        // Inline script to set data-color-mode before first paint.
        // Reads localStorage ('markuxt-color-mode'), falls back to OS preference.
        // This prevents the FOUC (flash of wrong color mode) that would occur
        // if we waited for Vue hydration in the ColorModeToggle component.
        {
          innerHTML: '!function(){var e=localStorage.getItem("markuxt-color-mode");document.documentElement.setAttribute("data-color-mode",e==="light"||e==="dark"?e:matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light")}()',
        },
        // Inline script to prevent a flash of the default language on static
        // hosting. Static HTML is prerendered in the default locale (en), but
        // i18n switches to the user's saved locale (i18n_locale cookie) during
        // client hydration. If the saved locale differs from the prerendered
        // <html lang>, hide the page until i18n applies the correct locale —
        // avoiding both the language flash and the layout reflow that shifts
        // the language switcher. Revealed by plugins/i18n-fouc.client.ts.
        {
          innerHTML: '!function(){try{var d=document.documentElement,p=d.lang||"en",c=document.cookie.match(/(?:^|; )i18n_locale=([^;]+)/),s=c?decodeURIComponent(c[1]):"";if(s&&s!==p){d.style.visibility="hidden";setTimeout(function(){d.style.visibility=""},2e3)}}catch(e){}}()',
        },
      ],
    },
    pageTransition: { name: 'page', mode: 'out-in' },
    baseURL: PUBLIC_BASE_URL,
  },

  // CSS — resolve relative to layer root, not the consuming site
  css: [resolve(__dirname, 'src/styles/main.css'), resolve(__dirname, 'src/styles/theme.css')],

  // Content module configuration
  content: {
    // Binary asset files (images, videos, …) live next to their markdown and
    // are served as static files from /_markuxt/ (synced by
    // syncContentAssets above). They must NEVER be ingested by @nuxt/content:
    // the old binary-assets transformer stored each file's raw bytes as
    // `body`, base64-bloating the generated api/_content/cache.*.json enough
    // to exceed static hosts' single-file size limits (e.g. GitHub Pages'
    // 25 MiB). Ignoring them keeps the cache tiny AND suppresses the
    // ".X files are not supported … falling back to raw content" warnings
    // the transformer existed to silence. Entries are RegExp source strings
    // @nuxt/content tests against the normalized key path (its ':' → '/'),
    // so we anchor on extension at end-of-string.
    ignores: [
      // images
      '\\.(png|jpe?g|gif|webp|avif|bmp|ico|svg|tiff)$',
      // video
      '\\.(mp4|webm|mov|avi|mkv|m4v|wmv)$',
      // audio
      '\\.(mp3|ogg|wav|flac|m4a|aac)$',
      // documents / archives / fonts
      '\\.(pdf|zip|tar|gz|docx?|xlsx?|pptx?|woff2?|ttf|eot)$',
    ],
    highlight: {
      theme: {
        default: 'github-light',
        dusk: 'github-dark',
      },
    },
    navigation: {
      fields: ['icon', 'title', 'description'],
    },
    markdown: {
      tags: {
        img: 'ProseImg',
        video: 'ProseVideo',
      },
      remarkPlugins: {
        'remark-math': {},
      },
      rehypePlugins: {
        'rehype-katex': {
          output: 'htmlAndMathml',
          strict: false,
        },
      },
    },
  },

  // Nitro configuration
  nitro: {
    baseURL: PUBLIC_BASE_URL,
    prerender: {
      // Don't fail the build on crawler 404s (locale-variant routes that
      // aren't public — the listing dedupe filters them out).
      failOnError: false,
    },
  },

  // TypeScript
  typescript: {
    strict: true,
    typeCheck: false,
  },

  // Vite
  vite: {
    optimizeDeps: {
      include: ['@nuxt/content', 'mermaid'],
    },
    build: {
      // Mermaid's lazily loaded diagram chunk is ~580 KB (only fetched on
      // pages with a ```mermaid block), so Vite's default 500 kB limit warns
      // on every build. Manual code splitting is not an option: splitting that
      // chunk breaks Mermaid at runtime ("h is not a function").
      chunkSizeWarningLimit: 600,
    },
  },
});
