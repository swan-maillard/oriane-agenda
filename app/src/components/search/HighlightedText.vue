<script setup lang="ts">
import { computed } from 'vue'
import { highlight } from './highlight'

const { text, query } = defineProps<{ text: string; query: string }>()
const segments = computed(() => highlight(text, query))
</script>

<template>
  <span
    ><template v-for="(s, i) in segments" :key="i"
      ><mark v-if="s.match" class="highlighted">{{ s.text }}</mark
      ><template v-else>{{ s.text }}</template></template
    ></span
  >
</template>

<style scoped lang="scss">
.highlighted {
  border-radius: var(--radius-sm);
  background: var(--pastel-jaune-vanille);
  color: inherit;
  font-weight: var(--font-weight-bold);
}

@media (forced-colors: active) {
  .highlighted {
    background: Mark;
    color: MarkText;
  }
}
</style>
