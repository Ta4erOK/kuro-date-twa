import test from 'node:test'
import assert from 'node:assert/strict'
import { DATES, passes, pool, pickRandom } from '../src/data/index.js'
import { ALL } from '../src/data/constants.js'

test('база: 180 идей, уникальные id', () => {
  assert.equal(DATES.length, 180)
  const ids = new Set(DATES.map((d) => d.id))
  assert.equal(ids.size, DATES.length)
})

test('поля каждой записи корректны', () => {
  for (const d of DATES) {
    assert.ok(d.id && d.title && d.desc, `пустые поля у ${d.id}`)
    assert.ok(Array.isArray(d.ambience) && d.ambience.length > 0, `ambience у ${d.id}`)
    assert.ok(Array.isArray(d.seasons) && d.seasons.length > 0, `seasons у ${d.id}`)
    assert.ok(['short', 'medium', 'long'].includes(d.dur), `dur у ${d.id}`)
    assert.ok(['free', 'low', 'mid', 'high'].includes(d.budget), `budget у ${d.id}`)
    assert.equal(typeof d.solo, 'boolean', `solo у ${d.id}`)
  }
})

test('фильтр по атмосфере', () => {
  const list = pool({ ambiences: ['food'] })
  assert.ok(list.length > 0 && list.length < 180)
  assert.ok(list.every((d) => d.ambience.includes('food')))
})

test('solo-режим оставляет только solo', () => {
  const list = pool({ mode: 'solo' })
  assert.ok(list.length > 60)
  assert.ok(list.every((d) => d.solo))
})

test('фильтр по сезону', () => {
  const list = pool({ season: 'winter' })
  assert.ok(list.length > 0)
  assert.ok(list.every((d) => d.seasons.includes('winter')))
})

test('длительность и бюджет', () => {
  const list = pool({ durations: ['short'], budgets: ['free'] })
  assert.ok(list.length > 0)
  assert.ok(list.every((d) => d.dur === 'short' && d.budget === 'free'))
})

test('исключение выпавших', () => {
  const first = DATES[0]
  assert.equal(passes(first, { exclude: new Set([first.id]) }), false)
  const list = pool({ exclude: [first.id] })
  assert.ok(!list.some((d) => d.id === first.id))
  assert.equal(list.length, 179)
})

test('pickRandom возвращает элемент пула', () => {
  const list = pool({})
  const pick = pickRandom(list, () => 0.5)
  assert.ok(list.includes(pick))
  assert.equal(pickRandom([], () => 0.5), null)
})

test('сезоны ALL охватывают все четыре', () => {
  assert.deepEqual(ALL.slice().sort(), ['autumn', 'spring', 'summer', 'winter'])
})
