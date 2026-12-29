<template>
  <section class="members-section" v-if="members.length > 0">
    <div v-for="category in categorizedMembers" :key="category.key" class="members-category">
      <h3 class="members-category__title" v-if="groupBy">{{ category.name }}</h3>
      <div
        class="members-grid"
        :class="{ 'members-grid--count-4': category.members.length === 4 }"
      >
        <MemberCard
          v-for="member in category.members"
          :key="member._id"
          :member="member"
          :heading-level="headingLevel"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
interface Member {
  name: string
  slug: string
  role?: string
  title?: string
  email?: string
  scholar?: string
  image?: string
  interests?: string[]
  category?: string
  order?: number
  _path?: string
  _id?: string
  [key: string]: any  // Preserve all Nuxt Content fields
}

interface Props {
  members: Member[]
  groupBy?: boolean
  /** Heading level of each member card's name (see MemberCard). */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
}

const props = withDefaults(defineProps<Props>(), {
  groupBy: true,
  headingLevel: 3
})

const { t } = useI18n()
// Categories + ordering come from appConfig (nuxt.config.ts), with a fallback.
const { categoryKeys, categoryName } = useMemberCategories()

// Sort members by category order (unknown categories last), then by order
// field — canonical rule shared with MembersListing (see sortMembers).
const sortedMembers = computed(() => sortMembers(props.members, categoryKeys.value))

const categorizedMembers = computed(() => {
  if (!props.groupBy) {
    return [{
      // `key` is a STABLE identifier — NOT the translated `name`. Using the
      // translated name as the v-for key made it change between SSR (default
      // locale) and client (saved locale), so Vue treated the category as a
      // brand-new node on hydration and re-rendered the whole grid alongside
      // the SSR one → duplicate member cards. See MembersGrid template.
      key: '__all',
      name: t('members.section'),
      members: sortedMembers.value
    }]
  }

  const groups: Record<string, Member[]> = {}
  const fallbackCat = categoryKeys.value[0] || ''

  for (const member of sortedMembers.value) {
    // Known categories group under themselves; anything else falls back to the
    // first category so no member is silently dropped from a grouped view.
    const cat = member.category && categoryKeys.value.includes(member.category)
      ? member.category
      : fallbackCat
    if (!groups[cat]) {
      groups[cat] = []
    }
    groups[cat].push(member)
  }

  // Return groups in configured order, skipping empty ones.
  return categoryKeys.value
    .filter(key => groups[key] && groups[key].length > 0)
    .map(key => ({
      key,
      name: categoryName(key),
      members: groups[key] ?? []
    }))
})
</script>

<style scoped>
.members-section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3xl);
}

.members-category {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xl);
  /* Query container so the grid's column count can track its real width,
     not the viewport. */
  container-type: inline-size;
}

.members-category__title {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--color-primary);
  padding-bottom: var(--spacing-sm);
  border-bottom: 2px solid var(--color-border);
}

.members-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--spacing-xl);
}

/* Exactly 4 members: 4×1 when there's room for four ~260px cards, otherwise
   2×2 (never the 3+1 auto-fill collapses to at medium widths), stacking to a
   single column when narrow. Breakpoints are container-based (4×260 + 3×gap
   ≈ 1136px is where four columns fit at the card min). */
.members-grid--count-4 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  max-width: 880px;
  margin-inline: auto;
}

@container (min-width: 1136px) {
  .members-grid--count-4 {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    max-width: none;
    margin-inline: 0;
  }
}

@container (max-width: 600px) {
  .members-grid--count-4 {
    grid-template-columns: 1fr;
    max-width: 420px;
  }
}

@media (max-width: 640px) {
  .members-grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: var(--spacing-lg);
  }
}
</style>
