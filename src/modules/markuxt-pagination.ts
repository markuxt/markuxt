import { defineNuxtModule, useLogger } from '@nuxt/kit'
import { paginatedSections, type MarkuxtAppConfigLike } from '../utils/markuxt-pagination'

/**
 * Pagination of the section listings — build half. Reads
 * `appConfig.markuxt.pagination` from nuxt.config.ts (build time, like every
 * other markuxt option) and, when at least one section has a page size, adds
 * the prerender driver `/__markuxt/paginate` (server/routes/__markuxt/paginate.get.ts)
 * so `nuxt generate` writes every page file. The runtime half is
 * composables/useSectionListing.ts; the rules live in utils/markuxt-pagination.ts.
 */
export default defineNuxtModule({
  meta: { name: 'markuxt-pagination' },
  setup(_options, nuxt) {
    const logger = useLogger('markuxt')
    const appConfig = nuxt.options.appConfig as MarkuxtAppConfigLike
    const sections = paginatedSections(appConfig)
    if (!sections.length) return

    const configured = Object.keys(appConfig.markuxt?.pagination ?? {})
    const ignored = configured.filter((key) => !sections.includes(key as (typeof sections)[number]))
    if (ignored.length) {
      logger.warn(
        `\`appConfig.markuxt.pagination\`: ${ignored.join(', ')} ignored — expected a section `
        + '(members, publications, projects, positions, news) with a positive per-page size.',
      )
    }

    // The crawler sees routes with the base prefix on sub-path builds.
    const driver = (nuxt.options.app.baseURL || '/').replace(/\/+$/, '') + '/__markuxt/paginate'
    nuxt.hook('nitro:config', (nitroConfig) => {
      const prerender = nitroConfig.prerender ?? {}
      const routes = [...(prerender.routes ?? [])]
      routes.push(driver)
      nitroConfig.prerender = { ...prerender, routes }
    })
  },
})
