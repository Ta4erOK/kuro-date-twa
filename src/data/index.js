import home from './home-cozy.js'
import food from './food.js'
import active from './active.js'
import outdoor from './outdoor.js'
import culture from './culture.js'
import fun from './fun.js'

export const DATES = [...home, ...food, ...active, ...outdoor, ...culture, ...fun]

// Проверка, подходит ли свидание под фильтры.
// filters: { ambiences: string[], season: string|null, durations: string[], budgets: string[], mode: 'pair'|'solo', exclude: Set|string[] }
export function passes(date, filters) {
  const { ambiences = [], season = null, durations = [], budgets = [], mode = 'pair', exclude = [] } = filters

  if (mode === 'solo' && !date.solo) return false
  if (ambiences.length && !date.ambience.some((a) => ambiences.includes(a))) return false
  if (season && !date.seasons.includes(season)) return false
  if (durations.length && !durations.includes(date.dur)) return false
  if (budgets.length && !budgets.includes(date.budget)) return false

  const ex = exclude instanceof Set ? exclude : new Set(exclude)
  if (ex.has(date.id)) return false

  return true
}

// Отфильтрованный пул
export function pool(filters) {
  return DATES.filter((d) => passes(d, filters))
}

// Случайный элемент
export function pickRandom(list, random = Math.random) {
  if (!list.length) return null
  return list[Math.floor(random() * list.length)]
}
