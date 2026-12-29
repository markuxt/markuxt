/**
 * Page endpoint of the section listings:
 *
 *   /api/markuxt/<section>/pages/<page>.<locale>.json
 *   /api/markuxt/members/pages/<category>/<page>.<locale>.json
 *   /api/markuxt/<section>/pages/index.<locale>.json   → counts only
 *
 * Returns one page of listing items — frontmatter only, no Markdown bodies —
 * plus the totals a pager needs. During `nuxt generate` every page of every
 * locale is written as a static file (routes/__markuxt/paginate.get.ts lists
 * them), so on a static host a page change is one small JSON request. Only
 * sections with a page size in `appConfig.markuxt.pagination` are served;
 * anything else is a 404, like the unlisted-section pages.
 */

import {
  memberPageCategories,
  paginate,
  parsePageFile,
  perPageFor,
  slicePage,
  toListingItem,
  type PageResponse,
} from '../../../../../utils/markuxt-pagination'
import { markuxtConfig, sectionIsListed, sectionListing } from '../../../../utils/markuxt-pages'

export default defineEventHandler(async (event): Promise<PageResponse> => {
  const section = getRouterParam(event, 'section') ?? ''
  const segments = (getRouterParam(event, 'page') ?? '').split('/').filter(Boolean)
  const notFound = () => createError({ statusCode: 404, statusMessage: 'Page Not Found' })

  if (!['members', 'publications', 'projects', 'positions', 'news'].includes(section)) throw notFound()

  // members: <category>/<file>; everyone else: <file>
  const file = segments.at(-1)
  const category = section === 'members' ? segments[0] : undefined
  if (!file || (section === 'members' && segments.length !== 2) || (section !== 'members' && segments.length !== 1)) throw notFound()
  const ref = parsePageFile(file)
  if (!ref) throw notFound()

  const appConfig = useAppConfig() as Parameters<typeof perPageFor>[0]
  const perPage = perPageFor(appConfig, section)
  if (perPage === null || !sectionIsListed(appConfig, section)) throw notFound()
  if (category && !memberPageCategories(appConfig).includes(category)) throw notFound()

  const items = await sectionListing(event, section, ref.locale, category)
  const { page, totalPages } = paginate(items, perPage, ref.page)

  const response: PageResponse = {
    section,
    locale: ref.locale,
    perPage,
    total: items.length,
    totalPages,
  }
  if (category) response.category = category
  if (ref.page === 'index') return response

  response.page = page
  response.items = slicePage(items, perPage, page).map(toListingItem)
  return response
})
