<script setup>
import { computed } from 'vue'
import { AMBIENCES, SEASONS, DURATIONS, BUDGETS } from '../data/constants.js'

const props = defineProps({
  modelValue: { type: Object, required: true },
  remaining: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
})
const emit = defineEmits(['update:modelValue'])

const f = computed(() => props.modelValue)

function toggle(key, id) {
  const cur = f.value[key] || []
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
  emit('update:modelValue', { ...f.value, [key]: next })
}

function setSeason(id) {
  emit('update:modelValue', { ...f.value, season: f.value.season === id ? null : id })
}

function setExclude(value) {
  emit('update:modelValue', { ...f.value, excludeShown: value })
}

function reset() {
  emit('update:modelValue', {
    ambiences: [],
    season: null,
    durations: [],
    budgets: [],
    excludeShown: f.value.excludeShown,
  })
}

const hasAny = computed(
  () =>
    f.value.ambiences.length ||
    f.value.season ||
    f.value.durations.length ||
    f.value.budgets.length
)
</script>

<template>
  <aside class="filters">
    <section class="filters__block">
      <h3>Атмосфера</h3>
      <div class="chips">
        <button
          v-for="a in AMBIENCES"
          :key="a.id"
          class="chip"
          :class="{ 'chip--on': f.ambiences.includes(a.id) }"
          @click="toggle('ambiences', a.id)"
        >
          {{ a.icon }} {{ a.label }}
        </button>
      </div>
    </section>

    <section class="filters__block">
      <h3>Сезон</h3>
      <div class="chips">
        <button
          v-for="s in SEASONS"
          :key="s.id"
          class="chip"
          :class="{ 'chip--on': f.season === s.id }"
          @click="setSeason(s.id)"
        >
          {{ s.icon }} {{ s.label }}
        </button>
      </div>
    </section>

    <section class="filters__block">
      <h3>Сколько времени</h3>
      <div class="chips">
        <button
          v-for="d in DURATIONS"
          :key="d.id"
          class="chip"
          :class="{ 'chip--on': f.durations.includes(d.id) }"
          @click="toggle('durations', d.id)"
        >
          {{ d.label }}
        </button>
      </div>
    </section>

    <section class="filters__block">
      <h3>Бюджет</h3>
      <div class="chips">
        <button
          v-for="b in BUDGETS"
          :key="b.id"
          class="chip"
          :class="{ 'chip--on': f.budgets.includes(b.id) }"
          @click="toggle('budgets', b.id)"
        >
          {{ b.label }}
        </button>
      </div>
    </section>

    <label class="check">
      <input
        type="checkbox"
        :checked="f.excludeShown"
        @change="setExclude($event.target.checked)"
      />
      <span>Не повторять выпавшие</span>
    </label>

    <footer class="filters__foot">
      <div class="filters__count">
        <strong>{{ remaining }}</strong>
        <span>из {{ total }} идей</span>
      </div>
      <button v-if="hasAny" class="btn btn--ghost btn--small" @click="reset">Сбросить</button>
    </footer>
  </aside>
</template>
