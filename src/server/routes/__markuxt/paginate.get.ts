/**
 * Prerender driver for the pagination endpoints.
 *
 * `/__markuxt/paginate` is added to the prerender routes by
 * modules/markuxt-pagination.ts. Nitro crawls the links of every HTML route it
 * prerenders, so this page answers with a link to every page file of every
 * paged section and locale (and repeats them in the `x-nitro-prerender`
 * header); the crawler then writes each `/api/markuxt/.../<n>.<locale>.json`
 * as a static file. The counts come from a real content query, so the build
 * emits exactly as many pages as the site has — no gaps, no empty pages.
 *
 * It also links every item's detail route: a paged listing only links the
 * page it shows, so this is what keeps the other detail pages in the build.
 *
 * Nothing on the site links here; it exists for the build (and for a human
 * who wants to see which page files a build produced).
 */

import { pageEndpoint, perPageFor, type PageFileRef } from '../../../utils/markuxt-pagination'
import { markuxtLocales, pagedTargets, sectionListing } from '../../utils/markuxt-pages'

export default defineEventHandler(async (event) => {
  const appConfig = useAppConfig() as Parameters<typeof perPageFor>[0]
  // Crawler routes carry the base on sub-path builds; nothing to add at the root.
  const base = (useRuntimeConfig(event).app.baseURL || '/').replace(/\/+$/, '')

  const routes = new Set<string>()
  const locales = markuxtLocales(event)
  for (const { section, category } of pagedTargets(appConfig)) {
    const perPage = perPageFor(appConfig, section) ?? 1
    for (const locale of locales) {
      const items = await sectionListing(event, section, locale, category)
      // A paged listing links only the items of the page it shows, so without
      // their routes here the crawler would never reach the other detail
      // pages. `_path` is the collapsed (locale-less) route every locale shares.
      for (const item of items) if (typeof item._path === 'string') routes.add(base + item._path)
      const totalPages = Math.max(1, Math.ceil(items.length / perPage))
      const refs: PageFileRef[] = [{ page: 'index', locale }]
      for (let page = 1; page <= totalPages; page++) refs.push({ page, locale })
      for (const ref of refs) routes.add(base + pageEndpoint(section, ref, category))
    }
  }
  const list = [...routes]

  setHeader(event, 'x-nitro-prerender', list.join(','))
  setHeader(event, 'content-type', 'text/html; charset=utf-8')
  const links = list.map((route) => `<li><a href="${route}">${route}</a></li>`).join('')
  return `<!doctype html><meta charset="utf-8"><title>markuxt page files</title><ul>${links}</ul>`
})
