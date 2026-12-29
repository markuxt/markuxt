/**
 * Shared server-side helpers for the pagination endpoints and the prerender
 * driver (see utils/markuxt-pagination.ts for the client half). Nitro
 * auto-imports everything under server/utils, but the endpoints import
 * explicitly so the dependency is visible.
 */

import type { H3Event } from 'h3'
import { serverQueryContent } from '#content/server'
import { mergeByPath } from '../../utils/content-merge'
import type { MarkuxtAppConfigLike, PaginatedSection } from '../../utils/markuxt-pagination'
import { memberPageCategories, orderForListing, perPageFor } from '../../utils/markuxt-pagination'
import { normalizePath } from '../../utils/markuxt-sections'

type AnyDoc = Record<string, any>

/** `appConfig.markuxt` as read at build/request time on the server. */
export function markuxtConfig(event: H3Event): NonNullable<MarkuxtAppConfigLike['markuxt']> {
  const appConfig = useAppConfig() as MarkuxtAppConfigLike
  return appConfig?.markuxt ?? {}
}

/** Locales the site builds pages for, in i18n definition order; the default
 *  locale alone when the module exposes none. */
export function markuxtLocales(event: H3Event): string[] {
  const i18n = (useRuntimeConfig(event).public as any)?.i18n
  const codes: string[] = (i18n?.locales ?? [])
    .map((l: any) => (typeof l === 'string' ? l : l?.code))
    .filter((c: unknown): c is string => typeof c === 'string' && c.length > 0)
  return codes.length ? [...new Set(codes)] : [defaultLocaleOf(event)]
}

export function defaultLocaleOf(event: H3Event): string {
  return (useRuntimeConfig(event).public as any)?.i18n?.defaultLocale || 'en'
}

/** A section is public only while listed in `appConfig.markuxt.navigation` —
 *  the same rule the route guard applies to the pages. */
export function sectionIsListed(appConfig: MarkuxtAppConfigLike | undefined, section: string): boolean {
  const navigation = appConfig?.markuxt?.navigation
  if (!Array.isArray(navigation)) return true
  const wanted = normalizePath(`/${section}`)
  return navigation.some((item) => normalizePath(item?.to) === wanted)
}

/** The (section, category) pairs a site paginates: members once per category,
 *  every other section once. Empty when nothing is configured. */
export function pagedTargets(appConfig: MarkuxtAppConfigLike | undefined): Array<{ section: PaginatedSection; category?: string }> {
  const out: Array<{ section: PaginatedSection; category?: string }> = []
  for (const section of ['members', 'publications', 'projects', 'positions', 'news'] as PaginatedSection[]) {
    if (perPageFor(appConfig, section) === null || !sectionIsListed(appConfig, section)) continue
    if (section === 'members') {
      for (const category of memberPageCategories(appConfig)) out.push({ section, category })
    } else {
      out.push({ section })
    }
  }
  return out
}

/** One section's listing in one locale: queried, locale-merged, ordered and
 *  filtered exactly as the unpaginated page would show it. */
export async function sectionListing(event: H3Event, section: string, locale: string, category?: string): Promise<AnyDoc[]> {
  const docs: AnyDoc[] = await serverQueryContent(event, `/${section}`)
    .where({ _hidden: { $ne: true } })
    .where({ _extension: 'md' })
    .find()

  const merged = mergeByPath(docs, locale, defaultLocaleOf(event), markuxtLocales(event))
  const config = markuxtConfig(event)
  const categoryKeys = (config.members?.categories ?? []).map((c) => c.key).filter(Boolean)
  const ordered = orderForListing(section, merged, categoryKeys)

  if (category && category !== 'all') {
    return ordered.filter((doc) => doc.category === category)
  }
  return ordered
}
