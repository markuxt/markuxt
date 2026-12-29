<template>
  <article class="member-card">
    <!-- Stretched link: makes the whole card clickable WITHOUT nesting <a>
         inside <a> (the email/scholar/orcid actions below are also <a>).
         Nested <a> is invalid HTML — the browser parser closes the outer <a>
         early, restructures the DOM, and breaks Vue hydration (duplicate
         member cards / mismatched photo-vs-name on refresh). -->
    <NuxtLink :to="memberLink" class="member-card__link" :aria-label="member.name" />
    <div class="member-card__image-wrapper">
      <ProgressiveImage
        v-if="imageUrl"
        :src="imageUrl"
        :alt="member.name"
        img-class="member-card__image"
        :bordered="false"
      />
      <div class="member-card__overlay">
        <a
          v-if="member.email"
          :href="`mailto:${member.email}`"
          class="member-card__action"
          :aria-label="t('members.sendEmail')"
          @click.stop
        >
          <Mail class="icon-inline" theme="outline" :size="20" fill="currentColor" :stroke-width="3.6" />
        </a>
        <a
          v-if="member.scholar"
          :href="member.scholar"
          target="_blank"
          rel="noopener"
          class="member-card__action"
          :aria-label="t('members.googleScholar')"
          @click.stop
        >
          <Google class="icon-inline" theme="outline" :size="20" fill="currentColor" :stroke-width="2.5" />
        </a>
        <a
          v-if="member.orcid"
          :href="`https://orcid.org/${member.orcid}`"
          target="_blank"
          rel="noopener"
          class="member-card__action"
          :aria-label="t('members.orcid')"
          @click.stop
        >
          <Orcid class="icon-inline" theme="outline" :size="20" fill="currentColor" :stroke-width="2.5" />
        </a>
      </div>
    </div>
    <div class="member-card__content">
      <component :is="`h${headingLevel}`" class="member-card__name">{{ member.name }}</component>
      <p class="member-card__role">{{ member.role || member.title }}</p>
      <p v-if="member.interests && member.interests.length" class="member-card__interests">
        {{ formattedInterests }}
      </p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Mail from '@icon-park/vue-next/es/icons/Mail'
import Google from '@icon-park/vue-next/es/icons/Google'
import Orcid from '@icon-park/vue-next/es/icons/IdCardH'

interface Member {
  name: string
  role?: string
  title?: string
  email?: string
  scholar?: string
  orcid?: string
  image?: string
  interests?: string[]
  category?: string
  order?: number
  _path?: string   // Nuxt Content route path (e.g., "/members/staff/salman-ijaz")
  _id?: string     // Nuxt Content internal ID (e.g., "content:members:staff:salman-ijaz.md")
}

interface Props {
  member: Member
  /** Heading level of the name — one below the heading that introduces the
   *  grid (the home page's <h2> section title, or a role sub-heading on the
   *  Members page). */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
}

const props = withDefaults(defineProps<Props>(), { headingLevel: 3 })

const { t } = useI18n()
const config = useRuntimeConfig()

const imageUrl = computed(() => {
  const resolved = resolveContentImage(props.member.image, props.member._id)
  if (!resolved) return ''

  const basePath = (config.app as { baseURL?: string }).baseURL || ''
  if (!basePath || basePath === '/') return resolved
  // Pass absolute URLs through; otherwise strip the base's trailing slash so
  // base + '/_markuxt/...' doesn't produce '//_markuxt/...'.
  if (/^(https?:)?\/\//.test(resolved) || resolved.startsWith('data:')) return resolved
  return basePath.replace(/\/+$/, '') + resolved
})

const formattedInterests = computed(() => {
  if (!props.member.interests) return ''
  return props.member.interests.slice(0, 3).join(' · ')
})

// Generate link to member detail page
const memberLink = computed(() => {
  if (props.member._path) {
    // _path is like "/members/staff/salman-ijaz"
    // Use it directly as route
    return props.member._path
  }
  // Fallback: generate from name with /members/ prefix
  return `/members/${props.member.name?.toLowerCase().replace(/\s+/g, '-') || ''}`
})
</script>

<style scoped>
.member-card {
  position: relative;
  background: var(--color-bg-alt);
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  border: 1px solid var(--color-border);
  transition: all var(--transition-base);
  text-decoration: none;
  display: block;
}

/* Stretched link: an invisible <a> covering the whole card so the entire
   card is clickable, while the action links stay as siblings (not nested). */
.member-card__link {
  position: absolute;
  inset: 0;
  z-index: 1;
}

/* The card clips its children, so the keyboard focus ring is drawn inside. */
.member-card__link:focus-visible {
  outline-offset: -3px;
  border-radius: var(--radius-xl);
}

.member-card:hover {
  transform: translateY(-8px) rotate(1deg);
  box-shadow: var(--shadow-xl);
  border-color: var(--color-secondary);
}

/* Fixed 3/4 portrait box. The image is contain-fit (whole photo visible). */
.member-card__image-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background: linear-gradient(135deg, var(--surface-brand) 0%, var(--surface-brand-strong) 100%);
}

/* The card fully controls its image sizing via :deep — ProgressiveImage is a
 * passive renderer by default (no imposed box/fit), so the 3/4 fill + contain
 * + hover zoom are all defined here, in the card's own CSS. */
.member-card__image-wrapper :deep(.prog-img) {
  display: block;
  width: 100%;
  height: 100%;
}
.member-card__image-wrapper :deep(.prog-img__img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--transition-slow);
}

.member-card:hover .member-card__image-wrapper :deep(.prog-img__img) {
  transform: scale(1.05);
}

.member-card__overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 2; /* above the stretched link so the action buttons are clickable */
  padding: var(--spacing-md);
  background: linear-gradient(transparent, var(--surface-media-overlay));
  display: flex;
  gap: var(--spacing-sm);
  opacity: 0;
  transform: translateY(100%);
  transition: all var(--transition-base);
}

.member-card:hover .member-card__overlay {
  opacity: 1;
  transform: translateY(0);
}

.member-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: var(--surface-raised);
  border-radius: var(--radius-full);
  color: var(--color-primary);
  transition: all var(--transition-fast);
}

.member-card__action:hover {
  background: var(--color-accent);
  color: var(--color-on-accent);
  transform: scale(1.1);
}

.member-card__content {
  padding: var(--spacing-lg);
}

.member-card__name {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-primary);
  margin-bottom: var(--spacing-xs);
  line-height: 1.3;
}

.member-card__role {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-secondary);
  margin-bottom: var(--spacing-sm);
}

.member-card__interests {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  line-height: 1.5;
}
</style>
