import { defineNuxtModule } from '@nuxt/kit'

/**
 * Head housekeeping that depends on the CONSUMING site's config, which the
 * layer's static `app.head` cannot know:
 *
 *  1. Web fonts — the layer loads Fraunces + DM Sans from Google Fonts for its
 *     default typography. A site that overrides `--font-display` / `--font-body`
 *     (and self-hosts its faces) sets `appConfig.markuxt.fonts: false` and the
 *     stylesheet + preconnects are dropped here, at config time — so they never
 *     reach any HTML, unlike a runtime unhead plugin. Google Fonts is also slow
 *     or unreachable from mainland-China networks, where several markuxt sites
 *     are hosted.
 *  2. Favicon — the layer's default `/images/logo.png` icon is removed when the
 *     site declares its own `rel="icon"` link (Nuxt merges head arrays, so both
 *     would otherwise be emitted), and it is prefixed with `app.baseURL` so it
 *     resolves when the site is served from a sub-path (GitHub project Pages).
 */
export default defineNuxtModule({
  meta: { name: 'markuxt-head' },
  setup(_options, nuxt) {
    const markuxt = (nuxt.options.appConfig as { markuxt?: { fonts?: boolean } }).markuxt
    const head = nuxt.options.app.head
    if (!head) return

    type Link = NonNullable<typeof head.link>[number]
    const links: Link[] = head.link ?? []
    const hrefOf = (link: Link) => (typeof link.href === 'string' ? link.href : '')
    // `rel` is a space-separated token list ("shortcut icon", "icon", …).
    const relTokens = (link: Link) => String(link.rel ?? '').split(/\s+/).filter(Boolean)
    const isGoogleFonts = (link: Link) =>
      hrefOf(link).startsWith('https://fonts.googleapis.com') || hrefOf(link).startsWith('https://fonts.gstatic.com')

    let result = markuxt?.fonts === false ? links.filter((link) => !isGoogleFonts(link)) : links

    const DEFAULT_ICON = '/images/logo.png'
    const isDefaultIcon = (link: Link) => relTokens(link).includes('icon') && hrefOf(link) === DEFAULT_ICON
    const hasOwnIcon = result.some((link) => relTokens(link).includes('icon') && !isDefaultIcon(link))
    if (hasOwnIcon) result = result.filter((link) => !isDefaultIcon(link))

    const base = nuxt.options.app.baseURL || '/'
    if (base !== '/') {
      const prefix = base.replace(/\/$/, '')
      result = result.map((link) => (isDefaultIcon(link) ? { ...link, href: prefix + DEFAULT_ICON } : link))
    }

    head.link = result
  },
})
