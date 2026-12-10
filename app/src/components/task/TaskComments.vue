<script setup lang="ts">
import type { TaskEvent, Uuid } from '@oriane/domain'
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import TextArea from '@/components/ui/TextArea.vue'
import { useTaskActions } from '@/composables/useTaskActions'
import { errorMessage } from '@/data/messages'
import { historyLines } from './taskText'

/** Comments added along the way (specs §3.2); each one is a history event. */
const { taskId, events, today } = defineProps<{
  taskId: Uuid
  events: TaskEvent[] | null
  today: string
}>()
const emit = defineEmits<{ added: [events: TaskEvent[]] }>()

const actions = useTaskActions()
const open = ref(false)
const text = ref('')
const error = ref<string>()
const comments = computed(() =>
  historyLines(
    (events ?? []).filter((e) => e.type === 'comment'),
    today,
  ),
)

function add(): void {
  const result = actions.addComment(taskId, text.value)
  if ('error' in result) {
    error.value = errorMessage(result.error)
    return
  }
  error.value = undefined
  text.value = ''
  emit('added', result.events)
}
</script>

<template>
  <DisclosureSection v-model:open="open" title="Commentaires" :count="comments.length || undefined">
    <div class="task-comments">
      <ul v-if="comments.length > 0" class="task-comments__list">
        <li v-for="c in comments" :key="c.id" class="task-comments__item">
          <span class="task-comments__date">{{ c.date }}</span>
          <span>{{ c.comment }}</span>
        </li>
      </ul>
      <form class="task-comments__form" novalidate @submit.prevent="add">
        <TextArea v-model="text" label="Nouveau commentaire" :rows="2" :error="error" />
        <AppButton type="submit" variant="secondary" size="sm">Ajouter le commentaire</AppButton>
      </form>
    </div>
  </DisclosureSection>
</template>

<style scoped lang="scss">
.task-comments,
.task-comments__form {
  display: grid;
  gap: var(--space-3);
  padding-top: var(--space-2);
}

.task-comments__form > :last-child {
  justify-self: end;
}

.task-comments__list {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.task-comments__item {
  display: grid;
  gap: var(--space-1);
  overflow-wrap: break-word;
  white-space: pre-line;
}

.task-comments__date {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
