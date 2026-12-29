/**
 * Locale-aware content variant MERGING (field-level) — the pure half.
 *
 * Used by listing pages (`mergeByPath`) and detail pages (`findOneContentDoc`),
 * and by the server-side pagination endpoints, which is why it lives in
 * `utils/` with no Nuxt/Vue imports: Nitro can bundle it as is.
 *
 * Locale variants share one route — their `_path` is collapsed by
 * `content-locale.ts` so e.g. `name.md` and `name.zh-CN.md` both map to
 * `/.../name`. A variant file may be PARTIAL: it only declares the frontmatter
 * fields (and body) that change for that language, and inherits everything else.
 *
 * This module merges all variants of one document into a single doc, resolving
 * EVERY field (and the body) PER FIELD through a priority chain:
 *
 *   tier 1 — current locale (exact match)   the active rendering language
 *   tier 2 — default locale                  the base doc
 *   tier 3 — remaining variants              ALWAYS, as a per-field fallback
 *            (i18n order, then alphabetical)
 *
 * Per-field fallback: for each field (and the body), the FIRST variant in this
 * order that DEFINES it wins. So if the current locale and the default both
 * omit a field (e.g. `orcid`), it is taken from the alphabetically-first
 * variant that has it — no data is lost just because the default file is
 * incomplete. Note this means a field/body only present in another language
 * CAN surface on the current page (e.g. a bio written only in zh-CN shows on
 * the en page when en has none); surface every-language metadata (orcid, image,
 * …) is the intent.
 *
 * The body and `_id` are taken from the highest-priority variant that HAS a
 * body (the "body provider"). Because locale variants are sibling files in the
 * same directory, relative asset paths (`assets/38.png`) resolve identically
 * regardless of which variant supplies `_id`.
 */

const LOCALE_SUFFIX_RE = /\.[a-z]{2}(?:-[a-z0-9]{2,3})?$/i

/** Strip a locale suffix from a _path: /.../hnrobert.zh → /.../hnrobert */
export function stripLocaleSuffix(p: string): string {
  return (p || '').replace(LOCALE_SUFFIX_RE, '')
}

/** Build the priority-ordered variant list for the target locale (highest
 *  first). Tier 3 (remaining variants) is ALWAYS appended as a per-field
 *  fallback — see module header. */
function priorityOrder<T extends { locale?: string }>(
  variants: T[],
  target: string,
  defaultLocale: string,
  localeOrder: string[],
): T[] {
  const ordered: T[] = []

  const exact = variants.find(v => v.locale === target)
  if (exact) ordered.push(exact)

  if (target !== defaultLocale) {
    const def = variants.find(v => v.locale === defaultLocale)
    if (def) ordered.push(def)
  }

  // Tier 3: the rest, ordered by i18n definition order then alphabetically.
  const used = new Set(ordered)
  const rest = variants
    .filter(v => !used.has(v))
    .sort((a, b) => {
      const ia = localeOrder.indexOf(a.locale || '')
      const ib = localeOrder.indexOf(b.locale || '')
      const ra = ia === -1 ? Number.MAX_SAFE_INTEGER : ia
      const rb = ib === -1 ? Number.MAX_SAFE_INTEGER : ib
      if (ra !== rb) return ra - rb
      return (a.locale || '').localeCompare(b.locale || '')
    })
  ordered.push(...rest)

  return ordered
}

// Keys owned by Nuxt Content / our bookkeeping — never merged across variants.
const META_KEYS = new Set([
  '_id', '_path', '_type', '_file', '_extension', '_dir',
  '_draft', '_partial', '_hidden', '_source', 'position',
  'draft', 'partial', 'navigation', 'toc', 'body', 'locale',
  'description', 'excerpt',
])

/** True if `doc` declares `key` as a user field with a usable value. */
function isDefinedField(doc: any, key: string): boolean {
  if (META_KEYS.has(key)) return false
  if (!(key in doc)) return false
  const v = doc[key]
  return v !== undefined && v !== null
}

/** MERGE all locale variants of ONE document into a single doc, resolving each
 *  field (and the body) through the priority chain. */
export function mergeLocaleVariants<T extends Record<string, any> & { locale?: string }>(
  variants: T[],
  target: string,
  defaultLocale: string,
  localeOrder: string[] = [],
): T | null {
  if (!variants || variants.length === 0) return null

  if (variants.length === 1) {
    const only = variants[0]
    if (only) {
      return { ...only, _path: stripLocaleSuffix(only._path || '') } as T
    }
  }

  const order = priorityOrder(variants, target, defaultLocale, localeOrder)

  // Body provider = highest-priority variant with a non-empty body.
  const bodyProvider = order.find(v => (v as any).body?.children?.length) || order[0]
  if (!bodyProvider) return null

  // Start from the body provider (correct _id for ContentRenderer + relative
  // asset resolution, plus the body AST), then overlay user fields from LOWEST
  // → HIGHEST priority so the highest-priority definition wins.
  const merged: any = { ...bodyProvider }
  for (let i = order.length - 1; i >= 0; i--) {
    const v = order[i]
    for (const key in v) {
      if (!isDefinedField(v, key)) continue
      merged[key] = v[key]
    }
  }
  // Body + _id always belong to the body provider; _path is the collapsed base.
  merged.body = bodyProvider.body
  merged._id = bodyProvider._id
  merged._path = stripLocaleSuffix(bodyProvider._path || '')
  merged.locale = target
  return merged as T
}

/** Listing-page dedup: group docs by base _path, MERGE each group per the
 * active locale, normalise _path to the base, preserve first-occurrence order. */
export function mergeByPath<T extends { _path?: string; locale?: string }>(
  docs: T[],
  target: string,
  defaultLocale: string,
  localeOrder: string[] = [],
): T[] {
  const byBase = new Map<string, T[]>()
  const order: string[] = []
  for (const d of docs) {
    const base = stripLocaleSuffix(d._path ?? '')
    if (!byBase.has(base)) {
      byBase.set(base, [])
      order.push(base)
    }
    byBase.get(base)!.push(d)
  }
  const out: T[] = []
  for (const base of order) {
    const merged = mergeLocaleVariants(byBase.get(base)!, target, defaultLocale, localeOrder)
    if (merged) {
      ;(merged as any)._path = base
      out.push(merged)
    }
  }
  return out
}
