import { MARKUXT_SECTIONS, normalizePath, sectionOf } from '../utils/markuxt-sections'

/**
 * Route guard: a markuxt section page (members, publications, projects,
 * positions, news) is reachable only while its path is listed in
 * `appConfig.markuxt.navigation`. Omitting a section from the navigation
 * therefore hides it entirely — header/footer links AND the page itself, which
 * 404s — instead of leaving an unlisted but reachable page behind a URL.
 *
 * Registered from a plugin with `addRouteMiddleware(..., { global: true })`.
 * (As `middleware/navigation-guard.ts` this file was never run: Nuxt only
 * auto-registers route middleware that is `.global` or named in a page's
 * `definePageMeta`, and nothing referenced it by name.) Unlisted sections are
 * also skipped during prerendering — modules/markuxt-section-prerender.ts — so
 * `nuxt generate` neither emits them nor logs a 404 for each.
 */
export default defineNuxtPlugin(() => {
  const nuxtApp = useNuxtApp()
  const appConfig = useAppConfig()
  const navigation = (appConfig.markuxt as { navigation?: Array<{ to: string }> } | undefined)?.navigation
  const allowed = new Set((navigation || []).map((item) => normalizePath(item.to)))

  addRouteMiddleware('markuxt-navigation-guard', (to) => {
    // A static host answers unknown URLs with the prerendered 404 page, whose
    // payload already carries the error while it hydrates — nothing to guard.
    if (nuxtApp.isHydrating && nuxtApp.payload.error) return

    const section = sectionOf(to.path)
    if (!(MARKUXT_SECTIONS as readonly string[]).includes(section) || allowed.has(section)) return

    if (import.meta.client) {
      // Show the error page but let the navigation abort, so the address stays
      // where the visitor was and "Back to home" / the header links navigate
      // normally. A fatal error would make Nuxt push the unlisted URL without
      // router state — home would then render under that address until reload.
      showError(createError({ statusCode: 404, statusMessage: 'Page Not Found' }))
    }
    // On the server (and during prerender) Nuxt turns `false` into its 404.
    return false
  }, { global: true })
})
