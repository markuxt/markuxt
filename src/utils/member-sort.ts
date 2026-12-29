/**
 * Canonical member ordering, shared by every place that lists members:
 * MembersGrid (grid display), MembersListing (role grouping) and the
 * server-side pagination endpoint.
 *
 * 1. by category — the order the categories are declared in
 *    `appConfig.markuxt.members.categories` (unknown categories last),
 * 2. then by the numeric `order:` frontmatter (missing → 999, i.e. last),
 * 3. then by `_path` so the sequence is stable.
 *
 * Grouping by role MUST sort first, otherwise role-section order silently
 * follows the raw content-query order (≈ file name order) instead of `order`.
 * Lives in `utils/` (no Vue/Nuxt imports) so Nitro can bundle it.
 */
export function sortMembers<T extends {
  category?: string
  order?: number | string
  _path?: string
  _id?: string
}>(members: T[], categoryKeys: string[]): T[] {
  const rank = (cat: string | undefined) => {
    const i = categoryKeys.indexOf(cat || '')
    return i === -1 ? categoryKeys.length : i
  }
  return [...members].sort((a, b) => {
    const catRankA = rank(a.category)
    const catRankB = rank(b.category)
    if (catRankA !== catRankB) {
      return catRankA - catRankB
    }
    const byOrder = (Number(a.order) || 999) - (Number(b.order) || 999)
    if (byOrder !== 0) return byOrder
    return String(a._path || a._id || '').localeCompare(String(b._path || b._id || ''))
  })
}
