/**
 * Pagination for the five section listings (Members, Publications, Projects,
 * Positions, News).
 *
 * Opt-in per site, in nuxt.config.ts:
 *
 *   appConfig: {
 *     markuxt: {
 *       pagination: {
 *         publications: 20,              // shorthand: items per page
 *         news: { perPage: 10 },         // same thing, spelled out
 *       },
 *     },
 *   }
 *
 * A section that is not listed keeps today's behaviour: one page, everything
 * on it, the whole listing in the page payload. A listed section is served
 * from a build-time index instead — one static JSON file per page
 * (`/api/markuxt/<section>/pages/<page>.<locale>.json`, members per category:
 * `/api/markuxt/members/pages/<category>/<page>.<locale>.json`) that carries
 * the frontmatter of that page's items only, no Markdown bodies. The listing
 * page fetches the page it shows, so the payload of a 700-paper site is one
 * page of cards instead of every document.
 *
 * Everything here is pure (no Vue/Nuxt imports) so the Nitro endpoints and the
 * page composable share the exact same rules.
 */

import { byDateDesc } from './content-date'
import { sortMembers } from './member-sort'

export const PAGINATED_SECTIONS = ['members', 'publications', 'projects', 'positions', 'news'] as const

export type PaginatedSection = (typeof PAGINATED_SECTIONS)[number]

export interface MarkuxtPaginationConfig {
  perPage?: number
}

/** `pagination.<section>` accepts a bare number or `{ perPage }`. */
export type MarkuxtPagination = Partial<Record<PaginatedSection, number | MarkuxtPaginationConfig>>

export interface MarkuxtAppConfigLike {
  markuxt?: {
    navigation?: Array<{ to: string }>
    members?: { categories?: Array<{ key: string }> }
    pagination?: MarkuxtPagination
  }
}

/** Items per page for a section, or null when the section is not paginated. */
export function perPageFor(appConfig: MarkuxtAppConfigLike | undefined, section: string): number | null {
  const raw = appConfig?.markuxt?.pagination?.[section as PaginatedSection]
  if (raw === undefined || raw === null) return null
  const perPage = typeof raw === 'number' ? raw : raw.perPage
  return Number.isFinite(perPage) && (perPage as number) > 0 ? Math.floor(perPage as number) : null
}

/** Sections that have a page size configured, in canonical order. */
export function paginatedSections(appConfig: MarkuxtAppConfigLike | undefined): PaginatedSection[] {
  return PAGINATED_SECTIONS.filter((section) => perPageFor(appConfig, section) !== null)
}

/** Category keys a members listing can be paged by: the configured ones plus
 *  the `all` pseudo-category. Empty when the site declares no categories —
 *  then members are only ever listed as a whole, under `all`. */
export function memberPageCategories(appConfig: MarkuxtAppConfigLike | undefined): string[] {
  const keys = (appConfig?.markuxt?.members?.categories ?? []).map((c) => c.key).filter(Boolean)
  return [...new Set(['all', ...keys])]
}

/**
 * Frontmatter keys a listing card never reads: the parsed Markdown body and
 * the structures derived from it. Dropping them is what makes a page file
 * small — everything else (title, authors, dates, images, `_id`/`_path` for
 * links and relative asset resolution) is kept, so a site's custom card
 * fields keep working without a schema.
 */
const LISTING_DROP_KEYS = new Set(['body', 'toc', 'excerpt', 'navigation', '_file', '_dir', '_draft', '_partial'])

export function toListingItem<T extends Record<string, any>>(doc: T): Omit<T, 'body' | 'toc' | 'excerpt' | 'navigation'> {
  const item: Record<string, any> = {}
  for (const key of Object.keys(doc)) {
    if (!LISTING_DROP_KEYS.has(key)) item[key] = doc[key]
  }
  return item as Omit<T, 'body' | 'toc' | 'excerpt' | 'navigation'>
}

/**
 * The order and filter a section's listing shows items in — the same the
 * unpaginated pages use, so flipping pagination on does not reshuffle a site:
 *
 *   news          dated items only, newest first
 *   publications  by year (descending), then title
 *   members       by category rank, numeric `order`, `_path` (sortMembers)
 *   projects      content order (the status filter is applied per page)
 *   positions     content order
 */
export function orderForListing<T extends Record<string, any>>(section: string, docs: T[], memberCategoryKeys: string[] = []): T[] {
  switch (section) {
    case 'news':
      return docs.filter((d) => typeof d.date === 'string').sort(byDateDesc)
    case 'publications':
      return [...docs].sort((a, b) => {
        const byYear = (Number(b.year) || 0) - (Number(a.year) || 0)
        return byYear || String(a.title ?? '').localeCompare(String(b.title ?? ''))
      })
    case 'members':
      return sortMembers(docs, memberCategoryKeys)
    default:
      return [...docs]
  }
}

export interface PageFileRef {
  /** 1-based page number, or 'index' for the section's page count. */
  page: number | 'index'
  locale: string
}

const PAGE_FILE_RE = /^(index|[1-9]\d{0,5})\.([A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*)\.json$/

/** Parse the last path segment of a page endpoint: `3.zh-CN.json`. */
export function parsePageFile(segment: string | undefined): PageFileRef | null {
  const m = PAGE_FILE_RE.exec(segment ?? '')
  if (!m) return null
  return { page: m[1] === 'index' ? 'index' : Number(m[1]), locale: m[2] ?? '' }
}

/** Inverse of parsePageFile. */
export function pageFileName(page: number | 'index', locale: string): string {
  return `${page}.${locale}.json`
}

/** Client path of a page endpoint (relative to the app base). */
export function pageEndpoint(section: string, ref: PageFileRef, category?: string): string {
  const file = pageFileName(ref.page, ref.locale)
  return category
    ? `/api/markuxt/${section}/pages/${encodeURIComponent(category)}/${file}`
    : `/api/markuxt/${section}/pages/${file}`
}

export interface PageResponse<T = Record<string, any>> {
  section: string
  category?: string
  locale: string
  perPage: number
  total: number
  totalPages: number
  page?: number
  items?: T[]
}

/** Split an ordered listing into pages; page numbers beyond the end are
 *  clamped, so a stale `?page=99` link shows the last page, not an error. */
export function paginate<T>(items: T[], perPage: number, requested: number | 'index'): { page: number; totalPages: number } {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / perPage))
  const page = requested === 'index' ? 1 : Math.min(Math.max(1, requested), totalPages)
  return { page, totalPages }
}

export function slicePage<T>(items: T[], perPage: number, page: number): T[] {
  return items.slice((page - 1) * perPage, page * perPage)
}
