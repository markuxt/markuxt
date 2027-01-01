/**
 * Data source of a section listing page — Members, Publications, Projects,
 * Positions, News.
 *
 * Two modes, chosen by `appConfig.markuxt.pagination` in nuxt.config.ts:
 *
 *  - Not configured for the section: exactly the previous behaviour. One
 *    `queryContent` of the whole section, locale-merged in the page payload;
 *    the page shows everything and no pager renders.
 *  - Configured: the page shows one page at a time, fetched from the static
 *    page files (`/api/markuxt/<section>/pages/<n>.<locale>.json`, members
 *    per category). Page 1 ships in the prerendered payload; another page or
 *    locale is one small request. Items arrive already in listing order and
 *    carry frontmatter only (no Markdown bodies).
 *
 * The current page is mirrored into `?page=` so a page can be linked to; on a
 * static host the server ignores the query and the client restores it.
 */

import type { ComputedRef, Ref, MaybeRefOrGetter } from 'vue'
import { computed, ref, toValue, watch } from 'vue'
import { mergeByPath } from '../utils/content-merge'
import {
  pageFileName,
  perPageFor,
  type PageResponse,
  type PaginatedSection,
} from '../utils/markuxt-pagination'

export interface SectionListing<T> {
  /** The items of the current page (or of the whole listing when not paginated). */
  items: ComputedRef<T[]>
  /** Whether the section is served from page files. */
  paginated: boolean
  page: Ref<number>
  totalPages: ComputedRef<number>
  total: ComputedRef<number>
  pending: Ref<boolean>
  /** Go to a page (clamped to what exists); scrolls the listing into view. */
  setPage: (page: number) => void
}

export function useSectionListing<T extends Record<string, any>>(
  section: PaginatedSection,
  options: { category?: MaybeRefOrGetter<string | undefined> } = {},
): SectionListing<T> {
  const appConfig = useAppConfig() as Parameters<typeof perPageFor>[0]
  const perPage = perPageFor(appConfig, section)
  const locale = useActiveLocale()
  const route = useRoute()
  const router = useRouter()

  if (perPage === null) {
    const defaultLocale = useDefaultLocale()
    const localeOrder = useLocaleOrder()
    const { data, pending } = useAsyncData(`${section}-${locale.value}`, async () => {
      const docs = await queryContent(`/${section}`)
        .where({ _hidden: { $ne: true } })
        .where({ _extension: 'md' }).find()
      return mergeByPath(docs, locale.value, defaultLocale, localeOrder.value)
    }, { watch: [locale] })
    const items = computed<T[]>(() => (data.value ?? []) as unknown as T[])
    return {
      items,
      paginated: false,
      page: ref(1),
      totalPages: computed(() => 1),
      total: computed(() => items.value.length),
      pending,
      setPage: () => {},
    }
  }

  const category = computed(() => toValue(options.category) || '')

  // A `?page=` link is honoured client-side; the prerendered page is always page 1.
  const requested = Number.parseInt(String(route.query.page ?? ''), 10)
  const page = ref(Math.max(1, Number.isFinite(requested) ? requested : 1))

  const file = computed(() => pageFileName(page.value, locale.value))
  const url = computed(() =>
    category.value
      ? `/api/markuxt/${section}/pages/${encodeURIComponent(category.value)}/${file.value}`
      : `/api/markuxt/${section}/pages/${file.value}`,
  )
  // The key names the page and locale it was set up with, so a hard load of
  // `?page=3` fetches page 3 instead of hydrating page 1's payload under that key.
  const { data, pending } = useFetch<PageResponse<T>>(url, {
    key: `${section}-${category.value}-page-${page.value}-${locale.value}`,
  })

  const items = computed<T[]>(() => data.value?.items ?? [])
  const totalPages = computed(() => data.value?.totalPages ?? 1)
  const total = computed(() => data.value?.total ?? 0)

  // The endpoint clamps an out-of-range page to the last one; follow it so
  // the pager and the URL agree with what is shown.
  watch(data, (value) => {
    if (value?.page && value.page !== page.value) page.value = value.page
  })

  // Another category is another listing: start again at its first page.
  watch(category, () => {
    if (page.value !== 1) page.value = 1
  })

  if (import.meta.client) {
    watch(page, (value) => {
      const query = { ...route.query }
      if (value > 1) query.page = String(value)
      else delete query.page
      router.replace({ query })
    })
  }

  // Changing the page scrolls back to the first item of the listing (the
  // `.listing-top` anchor the listing pages render above their list) and moves
  // focus there, so keyboard and screen-reader users start at the new page.
  const setPage = async (next: number) => {
    page.value = Math.min(Math.max(1, next), totalPages.value)
    if (import.meta.client) {
      await nextTick()
      const anchor = document.getElementById('markuxt-listing-top')
      if (anchor) {
        anchor.scrollIntoView({ behavior: 'smooth', block: 'start' })
        anchor.focus({ preventScroll: true })
      }
    }
  }

  return { items, paginated: true, page, totalPages, total, pending, setPage }
}
