/**
 * Locale-aware content variant merging — the reactive half.
 *
 * The pure merge functions (`mergeByPath`, `mergeLocaleVariants`,
 * `stripLocaleSuffix`) live in `utils/content-merge.ts` so the server-side
 * pagination endpoints can use them without pulling Vue/Nuxt into Nitro;
 * pages get them from there by auto-import. The module header over there
 * explains the per-field priority chain (current locale → default locale →
 * remaining variants).
 */

import { computed } from 'vue'

/** Active locale from the GLOBAL i18n instance, as a REACTIVE computed.
 *  Under `no_prefix` the local `useI18n()` composer lags client-side locale
 *  switches; the global `$i18n` (same source `LanguageSwitcher.vue` uses)
 *  tracks them reliably. Returns a computed so listing pages can watch it and
 *  re-merge when the locale changes. */
export function useActiveLocale() {
  const i18n = useNuxtApp().$i18n as any
  return computed(() => i18n?.locale?.value || 'en')
}

/** Default locale from runtime config (set by the layer nuxt.config). */
export function useDefaultLocale(): string {
  try {
    return (useRuntimeConfig().public as any)?.i18n?.defaultLocale || 'en'
  } catch {
    return 'en'
  }
}

/** Locale codes in i18n DEFINITION order, as a reactive computed (drives the
 *  tier-3 tiebreak). Falls back to [defaultLocale]. */
export function useLocaleOrder() {
  const i18n = useNuxtApp().$i18n as any
  return computed<string[]>(() => {
    const codes = (i18n?.locales?.value || []).map((l: any) => l?.code).filter(Boolean)
    return codes.length ? codes : [useDefaultLocale()]
  })
}
