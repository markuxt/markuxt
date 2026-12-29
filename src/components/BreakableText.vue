<template>
  <template v-for="(part, index) in parts" :key="index">
    <wbr v-if="index > 0" />{{ part }}
  </template>
</template>

<script setup lang="ts">
/**
 * Text with soft break opportunities after underscores. Identifiers such as
 * repository names (`26UL_dji_referee_protocol`) have no spaces, so a narrow
 * card would otherwise break them mid-word; `<wbr>` lets the browser prefer
 * the word boundaries without forcing a break.
 */
const props = defineProps<{
  text?: string
}>()

const parts = computed(() =>
  (props.text ?? '').split('_').flatMap((part, index) => (index ? [`_${part}`] : [part])),
)
</script>
