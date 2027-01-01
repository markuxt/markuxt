<template>
  <div class="positions-page">
    <div class="section">
      <div class="container">
        <SectionTitle
          :level="1"
          :overline="t('positions.overline')"
          :title="t('positions.title')"
          :description="t('positions.description')"
        />

        <div class="positions-intro">
          <p>
            {{ t('positions.intro') }}
          </p>
        </div>

        <!-- Positions Grid -->
        <span id="markuxt-listing-top" class="listing-top" tabindex="-1" />
        <div class="positions-grid" v-if="positionsList.length > 0">
          <NuxtLink
            v-for="position in positionsList"
            :key="position._path"
            :to="position._path || ''"
            class="position-card"
          >
            <div class="position-card__header">
              <h2 class="position-card__title">{{ position.title }}</h2>
              <span v-if="position.type" class="badge badge-accent">{{ position.type }}</span>
            </div>
            <p class="position-card__description" v-if="position.description">
              {{ position.description }}
            </p>
            <div class="position-card__footer">
              <span class="position-card__cta">{{ t('positions.viewDetails') }}</span>
            </div>
          </NuxtLink>
        </div>

        <div class="positions-coming-soon" v-else>
          <div class="placeholder-icon">
            <Briefcase class="icon-inline" theme="outline" :size="64" fill="var(--color-accent)" :stroke-width="2" />
          </div>
          <h2>{{ t('positions.noPositions') }}</h2>
          <p>{{ t('positions.checkBack') }}</p>
        </div>

        <Pagination
          v-if="paginated"
          :page="page"
          :total-pages="totalPages"
          @update:page="setPage"
        />

        <!-- General Inquiry -->
        <div class="positions-contact">
          <h2>{{ t('positions.interested') }}</h2>
          <p>
            {{ t('positions.contactText') }}
          </p>
          <a :href="`mailto:${contactEmail}`" class="btn btn-primary" v-if="contactEmail">
            {{ t('positions.contactDirector') }}
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Briefcase from '@icon-park/vue-next/es/icons/Briefcase'

const { t } = useI18n()
const appConfig = useAppConfig()
const contactEmail = computed(() => appConfig.markuxt?.contact?.email || '')

interface Position {
  title: string
  description?: string
  type?: string
  _path?: string
}

// One page at a time when `appConfig.markuxt.pagination.positions` is set in
// nuxt.config.ts; the whole listing otherwise.
const { items: positions, paginated, page, totalPages, setPage } = await useSectionListing<Position>('positions')

const positionsList = computed(() => positions.value || [])

useHead({
  title: () => t('positions.pageTitle'),
  meta: () => [
    { name: 'description', content: t('positions.pageDescription') }
  ]
})
</script>

<style scoped>
.positions-page {
  padding-top: var(--spacing-xl);
}

.positions-intro {
  background: var(--color-bg-alt);
  border-radius: var(--radius-xl);
  padding: var(--spacing-xl);
  margin-bottom: var(--spacing-3xl);
  border-left: 4px solid var(--color-secondary);
}

.positions-intro p {
  font-size: 1.0625rem;
  line-height: 1.7;
  color: var(--color-text-muted);
  margin: 0;
}

.positions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: var(--spacing-xl);
  margin-bottom: var(--spacing-3xl);
}

.position-card {
  background: var(--color-bg-alt);
  border-radius: var(--radius-xl);
  padding: var(--spacing-xl);
  border: 1px solid var(--color-border);
  transition: all var(--transition-base);
  text-decoration: none;
  display: flex;
  flex-direction: column;
}

.position-card:hover {
  border-color: var(--color-secondary);
  box-shadow: var(--shadow-xl);
  transform: translateY(-4px);
}

.position-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.position-card__title {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-primary);
  margin: 0;
  line-height: 1.3;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-radius: var(--radius-sm);
  flex-shrink: 0;
}

.badge-accent {
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.position-card__description {
  font-size: 0.9375rem;
  color: var(--color-text-muted);
  line-height: 1.6;
  margin-bottom: var(--spacing-lg);
  flex: 1;
}

.position-card__footer {
  margin-top: auto;
}

.position-card__cta {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-secondary);
  transition: color var(--transition-fast);
}

.position-card:hover .position-card__cta {
  color: var(--color-accent);
}

/* Coming Soon */
.positions-coming-soon {
  text-align: center;
  padding: var(--spacing-4xl) var(--spacing-lg);
  background: var(--color-bg-alt);
  border-radius: var(--radius-2xl);
  border: 1px dashed var(--color-border);
  margin-bottom: var(--spacing-3xl);
}

.placeholder-icon {
  margin-bottom: var(--spacing-lg);
  display: flex;
  justify-content: center;
  align-items: center;
}

.positions-coming-soon h2 {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--color-primary);
  margin-bottom: var(--spacing-md);
}

.positions-coming-soon p {
  font-size: 1.0625rem;
  color: var(--color-text-muted);
  margin: 0;
}

/* Contact Section */
.positions-contact {
  text-align: center;
  background: linear-gradient(135deg, var(--surface-brand) 0%, var(--surface-brand-strong) 100%);
  color: var(--color-on-brand);
  border-radius: var(--radius-2xl);
  padding: var(--spacing-3xl) var(--spacing-xl);
}

.positions-contact h2 {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
  color: inherit;
  margin-bottom: var(--spacing-md);
}

.positions-contact p {
  font-size: 1.0625rem;
  opacity: 0.9;
  max-width: 600px;
  margin: 0 auto var(--spacing-xl);
}

.positions-contact .btn {
  background: var(--surface-raised);
  color: var(--color-primary);
  border-radius: var(--radius-full); /* pill */
  padding: 0.75rem 1.25rem;
  box-shadow: var(--control-shadow);
}

.positions-contact .btn:hover {
  background: var(--color-accent);
  color: var(--color-on-accent);
}

@media (max-width: 768px) {
  .positions-grid {
    grid-template-columns: 1fr;
  }
}
</style>
