<script setup>
import { computed } from 'vue'
import { AMBIENCES, DURATIONS, BUDGETS, SEASONS } from '../data/constants.js'

const props = defineProps({
  date: { type: Object, required: true },
  favourite: Boolean,
  removable: Boolean,
})
defineEmits(['toggle-fav', 'remove'])

const amb = computed(() =>
  props.date.ambience.map((id) => AMBIENCES.find((a) => a.id === id)).filter(Boolean)
)
const dur = computed(() => DURATIONS.find((d) => d.id === props.date.dur))
const bud = computed(() => BUDGETS.find((b) => b.id === props.date.budget))
const seasons = computed(() => {
  const list = props.date.seasons || []
  if (list.length >= 4) return []
  return list.map((id) => SEASONS.find((s) => s.id === id)).filter(Boolean)
})
</script>

<template>
  <article class="ticket">
    <span class="ticket__notch ticket__notch--l" aria-hidden="true"></span>
    <span class="ticket__notch ticket__notch--r" aria-hidden="true"></span>

    <header class="ticket__top">
      <span class="ticket__label">idea of the night</span>
      <button
        class="heart"
        :class="{ 'heart--on': favourite }"
        :title="favourite ? 'Убрать из избранного' : 'В избранное'"
        :aria-pressed="favourite ? 'true' : 'false'"
        @click="$emit('toggle-fav')"
      >
        ♥
      </button>
    </header>

    <h2 class="ticket__title">{{ date.title }}</h2>
    <p class="ticket__desc">{{ date.desc }}</p>

    <p v-if="date.place" class="ticket__place">📍 {{ date.place }}</p>

    <div class="ticket__meta">
      <span v-for="a in amb" :key="a.id" class="tag">{{ a.icon }} {{ a.label }}</span>
      <span v-if="dur" class="tag tag--dur">⏱ {{ dur.label }}</span>
      <span v-if="bud" class="tag tag--money">₽ {{ bud.label }}</span>
      <span v-for="s in seasons" :key="s.id" class="tag tag--season">{{ s.icon }} {{ s.label }}</span>
    </div>

    <footer class="ticket__foot">
      <slot />
      <button v-if="removable" class="btn btn--ghost btn--small" @click="$emit('remove')">
        Убрать
      </button>
    </footer>
  </article>
</template>
