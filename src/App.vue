<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { DATES, passes } from './data/index.js'
import { initTelegram, telegramName, haptic, setBackButton, shareDate } from './telegram.js'
import { ALL, AMBIENCES, DURATIONS, BUDGETS } from './data/constants.js'
import FilterBar from './components/FilterBar.vue'
import DateTicket from './components/DateTicket.vue'

const LS = {
  fav: 'kd-fav',
  custom: 'kd-custom',
  history: 'kd-history',
  filters: 'kd-filters',
  mode: 'kd-mode',
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

const DEFAULTS = { ambiences: [], season: null, durations: [], budgets: [], excludeShown: false }

const mode = ref(localStorage.getItem(LS.mode) === 'solo' ? 'solo' : 'pair')
const tab = ref('spin')
const custom = ref(read(LS.custom, []))
const favIds = ref(read(LS.fav, []))
const history = ref(read(LS.history, []))
const filters = ref({ ...DEFAULTS, ...read(LS.filters, {}) })

const tgUser = ref('')

onMounted(() => {
  initTelegram()
  tgUser.value = telegramName()
})

const result = ref(null)
const spinning = ref(false)
const slotTitle = ref('')
const notice = ref('')
const searchAll = ref('')
let noticeTimer = null

const allDates = computed(() => [...DATES, ...custom.value])
const byId = computed(() => {
  const m = new Map()
  for (const d of allDates.value) m.set(d.id, d)
  return m
})
const favouriteDates = computed(() => allDates.value.filter((d) => favIds.value.includes(d.id)))

function scheduleNoticeClear() {
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = ''), 3200)
}

function baseFilters() {
  return { ...filters.value, mode: mode.value }
}

function currentPool(ignoreExclude = false) {
  const ex = new Set()
  if (!ignoreExclude && filters.value.excludeShown) {
    for (const h of history.value) ex.add(h.id)
    if (result.value) ex.add(result.value.id)
  }
  return allDates.value.filter((d) => passes(d, { ...baseFilters(), exclude: ex }))
}

const totalPool = computed(() => allDates.value.filter((d) => passes(d, baseFilters())).length)
const remaining = computed(() => currentPool().length)

const listDates = computed(() => {
  const q = searchAll.value.trim().toLowerCase()
  return allDates.value.filter((d) => {
    if (!passes(d, baseFilters())) return false
    if (!q) return true
    const hay = `${d.title} ${d.desc} ${d.place || ''}`.toLowerCase()
    return hay.includes(q)
  })
})

function titleById(id) {
  return byId.value.get(id)?.title ?? 'скрыто'
}

function spin() {
  if (spinning.value) return
  haptic('light')
  if (tab.value !== 'spin') tab.value = 'spin'

  let list = currentPool()
  if (!list.length) {
    if (filters.value.excludeShown && history.value.length) {
      history.value = []
      notice.value = 'Идеи закончились — начинаю заново'
      scheduleNoticeClear()
      list = currentPool()
    }
    if (!list.length) {
      notice.value = 'Под такие фильтры ничего нет — ослабь условия'
      scheduleNoticeClear()
      return
    }
  }

  spinning.value = true
  result.value = null
  const total = 20
  let step = 0

  const tick = () => {
    slotTitle.value = list[Math.floor(Math.random() * list.length)].title
    step++
    if (step >= total) {
      const chosen = list[Math.floor(Math.random() * list.length)]
      history.value = [
        { id: chosen.id, at: Date.now() },
        ...history.value.filter((h) => h.id !== chosen.id),
      ].slice(0, 60)
      result.value = chosen
      slotTitle.value = chosen.title
      spinning.value = false
      haptic('success')
      return
    }
    setTimeout(tick, 45 + Math.pow(step / total, 2) * 240)
  }
  tick()
}

function toggleFav(id) {
  if (!id) return
  haptic('medium')
  favIds.value = favIds.value.includes(id)
    ? favIds.value.filter((x) => x !== id)
    : [...favIds.value, id]
}

function shareResult() {
  if (!result.value) return
  haptic('light')
  if (!shareDate(result.value)) {
    notice.value = 'Поделиться можно только внутри Telegram'
    scheduleNoticeClear()
  }
}

function openHistory(entry) {
  const d = byId.value.get(entry.id)
  if (!d) return
  tab.value = 'spin'
  result.value = d
  slotTitle.value = d.title
}

// --- Свои свидания ---
const draft = ref({
  title: '',
  desc: '',
  place: '',
  ambience: ['cozy'],
  dur: 'medium',
  budget: 'free',
  solo: true,
})
const draftError = ref('')

function toggleDraftAmb(id) {
  const cur = draft.value.ambience
  draft.value.ambience = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
}

function addCustom() {
  const title = draft.value.title.trim()
  if (!title) {
    draftError.value = 'Придумай название идеи'
    return
  }
  draftError.value = ''
  const date = {
    id: 'c' + Date.now(),
    title,
    desc: draft.value.desc.trim() || 'Своя идея — детали на ваш вкус.',
    place: draft.value.place.trim(),
    ambience: draft.value.ambience.length ? [...draft.value.ambience] : ['cozy'],
    seasons: ALL,
    dur: draft.value.dur,
    budget: draft.value.budget,
    solo: draft.value.solo,
    custom: true,
  }
  custom.value = [date, ...custom.value]
  draft.value = {
    title: '',
    desc: '',
    place: '',
    ambience: ['cozy'],
    dur: 'medium',
    budget: 'free',
    solo: true,
  }
  notice.value = 'Добавлено в базу'
  scheduleNoticeClear()
}

function removeCustom(id) {
  custom.value = custom.value.filter((d) => d.id !== id)
  favIds.value = favIds.value.filter((x) => x !== id)
  if (result.value?.id === id) result.value = null
}

watch(filters, (v) => save(LS.filters, v), { deep: true })
watch(custom, (v) => save(LS.custom, v), { deep: true })
watch(favIds, (v) => save(LS.fav, v), { deep: true })
watch(history, (v) => save(LS.history, v.slice(0, 60)), { deep: true })
watch(mode, (v) => localStorage.setItem(LS.mode, v))

// Кнопка «Назад» в шапке Telegram возвращает на таб «Крутить»
watch(tab, (t) => {
  setBackButton(t !== 'spin', () => {
    tab.value = 'spin'
  })
})
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <div class="brand__mark">黒</div>
        <div class="brand__text">
          <div class="brand__name">KURO <span>DATE</span></div>
          <div class="brand__sub">рандомайзер свиданий<span v-if="tgUser"> · привет, {{ tgUser }} 👋</span></div>
        </div>
      </div>

      <div class="topbar__right">
        <div class="modeswitch">
          <button :class="{ 'is-on': mode === 'pair' }" @click="mode = 'pair'">Для двоих</button>
          <button :class="{ 'is-on': mode === 'solo' }" @click="mode = 'solo'">Solo</button>
        </div>
        <nav class="tabs">
          <button :class="{ 'is-on': tab === 'spin' }" @click="tab = 'spin'">Крутить</button>
          <button :class="{ 'is-on': tab === 'all' }" @click="tab = 'all'">Все идеи</button>
          <button :class="{ 'is-on': tab === 'fav' }" @click="tab = 'fav'">
            Избранное <span v-if="favIds.length" class="badge">{{ favIds.length }}</span>
          </button>
          <button :class="{ 'is-on': tab === 'mine' }" @click="tab = 'mine'">
            Мои <span v-if="custom.length" class="badge">{{ custom.length }}</span>
          </button>
        </nav>
      </div>
    </header>

    <main class="stage">
      <template v-if="tab === 'spin'">
        <FilterBar v-model="filters" :remaining="remaining" :total="totalPool" />

        <section class="spin-main">
          <div class="machine" :class="{ 'machine--spinning': spinning }">
            <div class="machine__eyebrow">
              {{ mode === 'solo' ? 'идея для одного' : 'идея для двоих' }}
            </div>

            <div v-if="!result && !spinning" class="machine__idle">
              <div class="machine__dice">🎲</div>
              <p>
                Жми «Крутить» — выберем одно из <strong>{{ remaining }}</strong> идей
              </p>
            </div>

            <div v-else-if="spinning" class="machine__rolling">
              <span class="machine__rolling-text">{{ slotTitle }}</span>
            </div>

            <DateTicket
              v-else-if="result"
              :key="result.id"
              :date="result"
              :favourite="favIds.includes(result.id)"
              @toggle-fav="toggleFav(result.id)"
            >
              <button class="btn btn--ghost btn--small" @click="spin">Ещё раз</button>
              <button class="btn btn--ghost btn--small" @click="shareResult">Поделиться</button>
            </DateTicket>
          </div>

          <button class="spinbtn" :disabled="spinning" @click="spin">
            <span class="spinbtn__icon">🎲</span>
            {{ result ? 'Крутить ещё' : 'Крутить' }}
          </button>

          <div v-if="history.length" class="history">
            <span class="history__label">Выпадало:</span>
            <button
              v-for="h in history.slice(0, 8)"
              :key="h.at"
              class="chip chip--mini"
              @click="openHistory(h)"
            >
              {{ titleById(h.id) }}
            </button>
          </div>
        </section>
      </template>

      <template v-else-if="tab === 'all'">
        <FilterBar v-model="filters" :remaining="remaining" :total="totalPool" />

        <section class="panel">
          <h2 class="panel__title">Все идеи</h2>
          <p class="panel__sub">
            {{ listDates.length }} из {{ allDates.length }} — листай, ищи, жми сердечко
          </p>
          <input
            v-model="searchAll"
            class="input searchbar"
            placeholder="Поиск по названию, описанию или месту…"
          />

          <div v-if="listDates.length" class="grid">
            <DateTicket
              v-for="d in listDates"
              :key="d.id"
              :date="d"
              :favourite="favIds.includes(d.id)"
              @toggle-fav="toggleFav(d.id)"
            />
          </div>
          <div v-else class="empty">
            <div class="empty__icon">🔍</div>
            <p>Ничего не нашлось — измени запрос или ослабь фильтры.</p>
          </div>
        </section>
      </template>

      <template v-else-if="tab === 'fav'">
        <section class="panel">
          <h2 class="panel__title">Избранное</h2>
          <p class="panel__sub" v-if="favouriteDates.length">
            {{ favouriteDates.length }} идей — держи под рукой
          </p>
          <div v-if="favouriteDates.length" class="grid">
            <DateTicket
              v-for="d in favouriteDates"
              :key="d.id"
              :date="d"
              :favourite="true"
              removable
              @toggle-fav="toggleFav(d.id)"
              @remove="toggleFav(d.id)"
            />
          </div>
          <div v-else class="empty">
            <div class="empty__icon">♡</div>
            <p>Пока пусто. Жми сердечко на понравившейся идее — она окажется здесь.</p>
            <button class="btn" @click="tab = 'spin'">Крутить</button>
          </div>
        </section>
      </template>

      <template v-else>
        <section class="panel">
          <h2 class="panel__title">Мои свидания</h2>
          <p class="panel__sub">Добавь свои идеи с местом — они попадут в общий пул</p>

          <form class="form" @submit.prevent="addCustom">
            <input v-model="draft.title" class="input" placeholder="Название идеи" maxlength="80" />
            <textarea
              v-model="draft.desc"
              class="input input--area"
              placeholder="Коротко опиши, что будем делать"
              maxlength="240"
              rows="2"
            ></textarea>
            <input
              v-model="draft.place"
              class="input"
              placeholder="Место / локация (необязательно)"
              maxlength="80"
            />

            <div class="form__row">
              <span class="form__label">Атмосфера</span>
              <div class="chips">
                <button
                  v-for="a in AMBIENCES"
                  :key="a.id"
                  type="button"
                  class="chip"
                  :class="{ 'chip--on': draft.ambience.includes(a.id) }"
                  @click="toggleDraftAmb(a.id)"
                >
                  {{ a.icon }} {{ a.label }}
                </button>
              </div>
            </div>

            <div class="form__row form__row--inline">
              <label class="field">
                <span>Время</span>
                <select v-model="draft.dur" class="input">
                  <option v-for="d in DURATIONS" :key="d.id" :value="d.id">{{ d.label }}</option>
                </select>
              </label>
              <label class="field">
                <span>Бюджет</span>
                <select v-model="draft.budget" class="input">
                  <option v-for="b in BUDGETS" :key="b.id" :value="b.id">{{ b.label }}</option>
                </select>
              </label>
              <label class="check check--inline">
                <input v-model="draft.solo" type="checkbox" />
                <span>Можно одному</span>
              </label>
            </div>

            <p v-if="draftError" class="form__error">{{ draftError }}</p>
            <button class="btn" type="submit">Добавить в базу</button>
          </form>

          <div v-if="custom.length" class="grid grid--mine">
            <DateTicket
              v-for="d in custom"
              :key="d.id"
              :date="d"
              :favourite="favIds.includes(d.id)"
              removable
              @toggle-fav="toggleFav(d.id)"
              @remove="removeCustom(d.id)"
            />
          </div>
          <p v-else class="empty__note">Своих идей пока нет</p>
        </section>
      </template>
    </main>

    <transition name="fade">
      <div v-if="notice" class="notice">{{ notice }}</div>
    </transition>
  </div>
</template>
