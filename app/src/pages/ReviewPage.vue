<script setup lang="ts">
import { startOfWeek, type ISODate, type TaskEvent } from '@oriane/domain'
import { computed, onMounted, ref, shallowRef, useId, watch } from 'vue'
import ReviewCounter from '@/components/review/ReviewCounter.vue'
import ReviewHistory from '@/components/review/ReviewHistory.vue'
import ReviewList from '@/components/review/ReviewList.vue'
import WeekNav from '@/components/review/WeekNav.vue'
import {
  buildCounters,
  eventsRange,
  pastWeeks,
  weekRange,
  type CounterKey,
} from '@/components/review/reviewModel'
import { eventsBetween } from '@/data/queries'
import { errorMessage } from '@/data/messages'
import { useDataStore } from '@/stores/data'

const data = useDataStore()
const today = computed(() => data.ctx().today)
const current = computed(() => startOfWeek(today.value))
const weekStart = ref<ISODate>(current.value)
const events = shallowRef<TaskEvent[]>([])
const loading = ref(true)
const failure = ref('')
const opened = ref<CounterKey | null>(null)
const panelId = useId()

const counters = computed(() =>
  buildCounters(weekStart.value, events.value, data.tasks, today.value),
)
const history = computed(() => pastWeeks(weekStart.value, events.value, data.tasks, today.value))
const openCounter = computed(() => counters.value.find((c) => c.key === opened.value))
const isEmpty = computed(() => counters.value.every((c) => c.count === 0))

let request = 0
async function load() {
  const mine = ++request
  loading.value = true
  failure.value = ''
  const { from, to } = eventsRange(weekStart.value, today.value, 4)
  try {
    const list = await eventsBetween(from, to)
    if (mine === request) events.value = list
  } catch (e) {
    if (mine === request) failure.value = errorMessage(e)
  } finally {
    if (mine === request) loading.value = false
  }
}

watch(weekStart, () => {
  opened.value = null
  void load()
})
onMounted(load)

function toggle(key: CounterKey) {
  opened.value = opened.value === key ? null : key
}
</script>

<template>
  <div class="review">
    <WeekNav
      :week-start="weekStart"
      :today="today"
      :current="current"
      :workdays="data.settings.workdays"
      @go="weekStart = $event"
    />
    <p v-if="failure" class="review__error" role="alert">{{ failure }}</p>
    <div class="review__grid" :aria-busy="loading">
      <ReviewCounter
        v-for="c in counters"
        :key="c.key"
        :kind="c.key"
        :count="c.count"
        :expanded="opened === c.key"
        :panel-id="panelId"
        @toggle="toggle(c.key)"
      />
    </div>
    <p v-if="!loading && !failure && isEmpty" class="review__empty">
      {{
        weekStart === current
          ? "Rien n'est encore enregistré pour cette semaine."
          : "Rien n'a été enregistré dans l'agenda cette semaine-là."
      }}
    </p>
    <ReviewList
      v-if="openCounter"
      :id="panelId"
      :counter="openCounter"
      :week="weekRange(weekStart, data.settings.workdays, today)"
      @close="opened = null"
    />
    <ReviewHistory
      v-if="!loading"
      :weeks="history"
      :workdays="data.settings.workdays"
      :today="today"
      @go="weekStart = $event"
    />
    <p class="review__note">
      Le bilan ne compte que ce qui est enregistré dans l'agenda : il ne dit pas tout votre travail.
    </p>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/tokens/breakpoints' as bp;

.review {
  display: grid;
  gap: var(--space-5);
  max-width: var(--page-max-width);
}

.review__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);

  @media (min-width: 52rem) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.review__error {
  margin: 0;
  color: var(--color-danger-ink);
}

.review__empty {
  margin: 0;
  color: var(--color-text-muted);
}

.review__note {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
