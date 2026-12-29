import { defineNuxtModule, useLogger } from '@nuxt/kit'
import { MARKUXT_SECTIONS, normalizePath, sectionOf } from '../utils/markuxt-sections'

/**
 * Keep the section pages a site has NOT listed in `navigation` out of the
 * prerendered output.
 *
 * The route guard (plugins/navigation-guard.ts) 404s those pages at runtime, so
 * rendering them during `nuxt generate` would only emit files that serve an
 * error — and the crawler would log a request error for each. Nitro's
 * `prerender.ignore` predicates receive the FULL crawler route, which carries
 * `app.baseURL` on sub-path builds (GitHub project Pages), so the base is
 * stripped first.
 *
 * Reads `navigation` from nuxt.config.ts `appConfig` only: Nuxt merges
 * `app.config.ts` values at runtime, after modules have run, so a site that
 * declares them there would look unlisted here and lose every section page.
 * Without a build-time list the module does nothing (and says so) rather than
 * guess; an explicitly empty `navigation: []` lists nothing, as configured.
 */
export default defineNuxtModule({
  meta: { name: 'markuxt-section-prerender' },
  setup(_options, nuxt) {
    const logger = useLogger('markuxt')
    const markuxt = (nuxt.options.appConfig as { markuxt?: { navigation?: Array<{ to: string }> } }).markuxt
    if (!Array.isArray(markuxt?.navigation)) {
      logger.warn(
        '`appConfig.markuxt.navigation` is not set in nuxt.config.ts — markuxt reads it at build time '
        + '(app.config.ts is not consulted), so every section page will be prerendered.',
      )
      return
    }

    const listed = new Set(markuxt.navigation.map((item) => normalizePath(item.to)))
    const unlisted = MARKUXT_SECTIONS.filter((section) => !listed.has(section))
    if (!unlisted.length) return

    const base = nuxt.options.app.baseURL || '/'
    const stripBase = (route: string) =>
      base !== '/' && route.startsWith(base) ? '/' + route.slice(base.length) : route

    nuxt.hook('nitro:config', (nitroConfig) => {
      const prerender = nitroConfig.prerender ?? {}
      const ignore = [...(prerender.ignore ?? [])]
      ignore.push((route: string) => unlisted.includes(sectionOf(stripBase(route)) as typeof unlisted[number]))
      nitroConfig.prerender = { ...prerender, ignore }
    })
  },
})
