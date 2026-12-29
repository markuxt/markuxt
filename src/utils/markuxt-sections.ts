/** Section listing pages the layer ships. Each one is public only while its
 * path is listed in `appConfig.markuxt.navigation` — see
 * plugins/navigation-guard.ts (runtime guard) and
 * modules/markuxt-section-prerender.ts (keeps unlisted ones out of the build). */
export const MARKUXT_SECTIONS = ['/members', '/publications', '/projects', '/positions', '/news'] as const

/**
 * Normalise a path or a navigation `to` for comparison: one leading slash, no
 * trailing slash, lower-case (vue-router matches routes case-insensitively, so
 * `/News/` must count as `/news`). `/` stays `/`.
 */
export function normalizePath(path: string | undefined | null): string {
  const trimmed = '/' + String(path ?? '').trim().replace(/^\/+/, '').replace(/\/+$/, '')
  return (trimmed === '/' ? '/' : trimmed).toLowerCase()
}

/** The section a route belongs to: `/members/alumni` → `/members`, `/` → `/`. */
export function sectionOf(path: string): string {
  return '/' + (normalizePath(path).split('/')[1] || '')
}

/**
 * Whether a page is listed in `appConfig.markuxt.navigation` — i.e. public.
 * Components use it to hide links into sections the site has switched off
 * (those 404): `v-if="sectionListed('/publications')"`.
 */
export function useSectionListed() {
  const appConfig = useAppConfig()
  const navigation = (appConfig.markuxt as { navigation?: Array<{ to: string }> } | undefined)?.navigation
  const listed = computed(() => new Set((navigation || []).map((item) => normalizePath(item.to))))
  return (to: string): boolean => listed.value.has(normalizePath(to))
}
