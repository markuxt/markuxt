import { computed } from 'vue'

/**
 * Resolve the site's member categories from `appConfig.markuxt.members.categories`
 * (defined in nuxt.config.ts).
 *
 * `key` is what authors put in a member's markdown frontmatter (`category:`);
 * `labelKey` is the i18n key translated into `name`. The array order is the
 * canonical display / filter / sort order. Everything is reactive to both the
 * config and the active locale, so a language switch re-translates the labels.
 *
 * There are NO built-in defaults — every consuming site declares its own
 * categories. With none configured, the Members page simply lists everyone
 * (no filter bar) and unknown category keys fall back to their raw label.
 */
export interface MemberCategoryConfig {
  key: string
  labelKey: string
  groupByRole?: boolean
}

export function useMemberCategories() {
  const appConfig = useAppConfig()
  const { t } = useI18n()

  // Cast: Nuxt derives the consumer's AppConfig type from its nuxt.config
  // literal, which need not spell out every optional field declared in
  // app.config.d.ts (e.g. `groupByRole`) — or the key at all (a site without
  // members omits `members` entirely), so the literal type has no `members`.
  const raw = computed(() =>
    ((appConfig as { markuxt?: { members?: { categories?: unknown[] } } }).markuxt?.members?.categories ??
      []) as MemberCategoryConfig[]
  )

  const categories = computed(() =>
    raw.value.map((c) => ({
      key: c.key,
      labelKey: c.labelKey,
      groupByRole: c.groupByRole ?? false,
      name: t(c.labelKey),
    })),
  )

  const categoryKeys = computed(() => raw.value.map((c) => c.key))

  /** Translate a member's `category` key into its display label. */
  const categoryName = (key?: string): string =>
    categories.value.find((c) => c.key === key)?.name || key || t('members.teamMember')

  return { categories, categoryKeys, categoryName }
}

