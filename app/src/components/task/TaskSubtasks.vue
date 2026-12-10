<script setup lang="ts">
import type { Task } from '@oriane/domain'
import { X } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import CheckboxField from '@/components/ui/CheckboxField.vue'
import DisclosureSection from '@/components/ui/DisclosureSection.vue'
import IconButton from '@/components/ui/IconButton.vue'
import TextField from '@/components/ui/TextField.vue'
import { useTaskActions } from '@/composables/useTaskActions'

/** Small steps checked one by one (specs §3.2), folded away by default. */
const { task } = defineProps<{ task: Task }>()
const actions = useTaskActions()
const open = ref(false)
const title = ref('')
const left = computed(() => task.subtasks.filter((s) => !s.done).length)

function add(): void {
  if (!('error' in actions.addSubtask(task.id, title.value))) title.value = ''
}
</script>

<template>
  <DisclosureSection
    v-model:open="open"
    title="Sous-tâches"
    :count="task.subtasks.length ? left : undefined"
  >
    <div class="task-subtasks">
      <ul v-if="task.subtasks.length > 0" class="task-subtasks__list">
        <li v-for="s in task.subtasks" :key="s.id" class="task-subtasks__item">
          <CheckboxField
            :model-value="s.done"
            :label="s.title"
            @update:model-value="actions.toggleSubtask(task.id, s.id)"
          />
          <IconButton
            :icon="X"
            size="sm"
            :label="`Retirer : ${s.title}`"
            @click="actions.removeSubtask(task.id, s.id)"
          />
        </li>
      </ul>
      <form class="task-subtasks__form" novalidate @submit.prevent="add">
        <TextField v-model="title" label="Nouvelle sous-tâche" autocomplete="off" />
        <AppButton type="submit" variant="secondary" size="sm">Ajouter</AppButton>
      </form>
    </div>
  </DisclosureSection>
</template>

<style scoped lang="scss">
.task-subtasks {
  display: grid;
  gap: var(--space-3);
  padding-top: var(--space-2);
}

.task-subtasks__list {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.task-subtasks__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  overflow-wrap: break-word;
}

.task-subtasks__form {
  display: flex;
  align-items: flex-end;
  gap: var(--space-2);

  > :first-child {
    flex: 1;
    min-width: 0;
  }
}
</style>
