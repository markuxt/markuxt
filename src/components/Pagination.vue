<template>
  <nav v-if="totalPages > 1" class="pagination" :aria-label="label('pagination.ariaLabel', 'Pagination')">
    <button
      type="button"
      class="pagination__nav"
      :disabled="page <= 1"
      :aria-disabled="page <= 1"
      @click="go(page - 1)"
    >
      <span aria-hidden="true">&lsaquo;</span>
      <span>{{ label('pagination.previous', 'Previous') }}</span>
    </button>

    <ul class="pagination__pages">
      <li v-for="(item, index) in entries" :key="item === null ? `gap-${index}` : item">
        <span v-if="item === null" class="pagination__gap" aria-hidden="true">&hellip;</span>
        <button
          v-else
          type="button"
          class="pagination__page"
          :class="{ 'is-current': item === page }"
          :aria-current="item === page ? 'page' : undefined"
          :aria-label="label('pagination.gotoPage', 'Go to page {page}', { page: item })"
          @click="go(item)"
        >
          {{ item }}
        </button>
      </li>
    </ul>

    <button
      type="button"
      class="pagination__nav"
      :disabled="page >= totalPages"
      :aria-disabled="page >= totalPages"
      @click="go(page + 1)"
    >
      <span>{{ label('pagination.next', 'Next') }}</span>
      <span aria-hidden="true">&rsaquo;</span>
    </button>

    <span class="pagination__status">{{ label('pagination.pageLabel', 'Page {page} of {total}', { page, total: totalPages }) }}</span>
  </nav>
</template>

<script setup lang="ts">
/**
 * Pager for the section listings, fed by useSectionListing(). Renders nothing
 * while a listing fits on one page.
 *
 * Labels come from the site's i18n messages (`pagination.*`); when a site's
 * locale files predate those keys the English fallback is shown instead of
 * the raw key. Windowed page numbers: first, last and the pages around the
 * current one, with an ellipsis for the rest.
 */
const props = defineProps<{
  page: number
  totalPages: number
}>()

const emit = defineEmits<{
  'update:page': [page: number]
}>()

const { t, te } = useI18n()

function label(key: string, fallback: string, params: Record<string, unknown> = {}) {
  return te(key) ? t(key, params) : fallback.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ''))
}

function go(page: number) {
  if (page < 1 || page > props.totalPages || page === props.page) return
  emit('update:page', page)
}

const WINDOW = 1

const entries = computed<(number | null)[]>(() => {
  const { page, totalPages } = props
  if (totalPages <= 5 + WINDOW * 2) return Array.from({ length: totalPages }, (_, i) => i + 1)

  const pages = new Set<number>([1, totalPages])
  for (let p = page - WINDOW; p <= page + WINDOW; p++) if (p >= 1 && p <= totalPages) pages.add(p)

  const sorted = [...pages].sort((a, b) => a - b)
  const out: (number | null)[] = []
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i]! - sorted[i - 1]! > 1) out.push(null)
    out.push(sorted[i]!)
  }
  return out
})
</script>

<style scoped>
.pagination {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-3xl, var(--spacing-xl));
  font-family: var(--font-body);
}

.pagination__pages {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

/* The global prose-list rules (`li` indent, the blue `ul > li::before` bullet)
   must not reach the page buttons. */
.pagination__pages > li {
  position: static;
  margin-bottom: 0;
  padding-left: 0;
}

.pagination__pages > li::before {
  content: none !important;
}

.pagination button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font: inherit;
  font-size: 0.9375rem;
  line-height: 1;
  min-height: 2.5rem;
  min-width: 2.5rem;
  padding: 0.6rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

/* breathing room between the ‹ › arrows and the label */
.pagination__nav {
  gap: 0.45em;
}

.pagination button:hover:not(:disabled) {
  border-color: var(--color-secondary);
  color: var(--color-secondary);
}

.pagination button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.pagination__page.is-current {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-bg);
  font-weight: 600;
}

.pagination__gap {
  color: var(--color-text-muted);
  padding: 0 var(--spacing-xs);
}

.pagination__status {
  flex-basis: 100%;
  text-align: center;
  font-size: 0.875rem;
  color: var(--color-text-muted);
  margin-top: var(--spacing-xs);
}

@media (max-width: 640px) {
  .pagination button {
    padding: 0.6rem 0.7rem;
  }
}
</style>
