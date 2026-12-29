import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { addDays } from '../src/domain/dates'
import { buildPlan, catchUpExtra, computeState, dailyTargets, dayDone, dayStatus, DEFAULT_CHALLENGE as C, divide, newMarks, splitDay, totalsByDate } from '../src/domain/plan'
import type { SetEntry } from '../src/domain/types'
import { emptyData, normalizeConfig, openRepository } from '../src/storage/db'
import { exportData, mergeBackup } from '../src/storage/transfer'

let n = 0
const set = (date: string, reps: number, exercise: SetEntry['exercise'] = 'pushups'): SetEntry => ({ id: `s${++n}`, date, reps, exercise, createdAt: `${date}T10:00:00`, variant: 'classic', note: '', auto: false })
const plan = buildPlan(C), sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const state = (sets: SetEntry[], now: string, cu: any = null) => computeState(C, plan, totalsByDate(sets), now, cu)
const both = (from: number, to: number, f = 1) => plan.dates.slice(from, to).flatMap((d, i) => [set(d, Math.round(plan.daily.pushups[from + i] * f)), set(d, Math.round(plan.daily.squats[from + i] * f), 'squats')])

describe('načrt', () => {
  it('100 dni od 5. 1. do 14. 4. 2027, skupaj natanko 43.000', () => {
    expect(plan.dates).toHaveLength(100); expect(plan.end).toBe('2027-04-14')
    expect(sum(plan.daily.pushups)).toBe(43000); expect(plan.cumulative.squats[99]).toBe(43000)
    expect(plan.blocks.map((b) => b.daily.pushups)).toEqual([250, 290, 330, 370, 410, 450, 490, 530, 570, 610])
    expect(plan.blocks[9].cumulative.pushups).toBe(43000)
  })
  it('vsota je natančna za poljuben cilj, trajanje in lestvico', () => {
    for (const g of [1, 99, 5000, 12345, 43000, 100001]) for (const d of [1, 2, 7, 14, 15, 30, 45, 100, 201, 365, 1000]) for (const r of [1, 0.87, 0.58, 0.31, 0.1]) { const t = dailyTargets(g, d, r); expect(sum(t), `${g}/${d}/${r}`).toBe(g); expect(Math.min(...t)).toBeGreaterThanOrEqual(0) }
  })
})
describe('plus in minus', () => {
  it('zjutraj nisi v minusu zaradi današnjega cilja', () => expect(state(both(0, 5), plan.dates[5]).ex.pushups).toMatchObject({ balance: 0, done: 1250, todayTarget: 250, expected: 1500 }))
  it('zaostanek in prednost', () => {
    expect(state(both(0, 4), plan.dates[5]).ex.pushups.balance).toBe(-250)
    expect(state([...both(0, 5), set(plan.dates[5], 300)], plan.dates[5]).ex.pushups.balance).toBe(50)
  })
  it('v kumulativo šteje vse, tudi pred začetkom, in je takoj v plusu', () => {
    const sets = [set('2026-12-29', 500), set(C.start, 10)]
    expect(state(sets, '2026-12-30').ex.pushups).toMatchObject({ done: 500, balance: 500 })
    expect(state(sets, C.start).ex.pushups).toMatchObject({ done: 510, balance: 500, todayTarget: 250 })
    expect(state([...sets, set('2027-04-20', 90)], '2027-04-20').ex.pushups.done).toBe(600)
  })
  it('po želji šteje samo od začetka izziva', () => expect(computeState({ ...C, count: 'start' }, plan, totalsByDate([set('2026-12-29', 500), set(C.start, 10)]), C.start).ex.pushups.done).toBe(10))
  it('začetek je lahko katerikoli dan', () => { for (const start of ['2026-12-29', '2027-02-28', '2028-02-29']) { const p = buildPlan({ ...C, start }); expect(p.dates[0]).toBe(start); expect(p.dates).toHaveLength(100); expect(new Set(p.dates).size).toBe(100) } })
  it('bloki brez lukenj pokrijejo poljubno trajanje', () => { for (const days of [1, 2, 9, 14, 15, 33, 45, 77, 100, 200, 201, 365, 777, 1000]) {
    const p = buildPlan({ ...C, start: '2026-12-31', days }); expect(p.dates).toHaveLength(days); expect(p.end).toBe(addDays('2026-12-31', days - 1)); expect(p.blocks.length).toBeLessThanOrEqual(20)
    expect(p.blocks.flatMap((b) => p.dates.slice(b.from, b.to + 1))).toEqual(p.dates); expect(p.blocks[p.blocks.length - 1].cumulative).toEqual({ pushups: 43000, squats: 43000 })
  } })
  it('dan je opravljen šele, ko sta dosežena oba cilja', () => {
    const d = plan.dates[3], p = set(d, plan.daily.pushups[3]), q = set(d, plan.daily.squats[3], 'squats')
    expect(dayDone(C, state([p], d))).toBe(false); expect(dayDone(C, state([p, q], d))).toBe(true); expect(dayDone(C, state([set('2026-12-30', 900)], '2026-12-30'))).toBe(false)
    expect(dayDone({ ...C, goals: { ...C.goals, squats: 0 } }, state([p], d))).toBe(true)
  })
  it('faze in dnevi', () => {
    expect(state([], '2026-12-29')).toMatchObject({ phase: 'before', daysToStart: 7, daysLeft: 100 })
    expect(state([], C.start)).toMatchObject({ phase: 'during', daysLeft: 100 }); expect(state([], '2027-04-14')).toMatchObject({ phase: 'during', daysLeft: 1 }); expect(state([], '2027-04-15').phase).toBe('after')
  })
  it('dodatek poravna zaostanek v izbranih dneh', () => {
    const now = plan.dates[5], s = state(both(0, 3), now), extra = catchUpExtra(s, 5), cu = { start: now, days: 5, extra }
    expect(extra.pushups).toBe(100)
    const sets = both(0, 3); for (let i = 5; i < 10; i++) sets.push(set(plan.dates[i], state(sets, plan.dates[i], cu).ex.pushups.todayTarget))
    expect(state(sets, plan.dates[10], cu).ex.pushups).toMatchObject({ balance: 0, todayTarget: 290 })
  })
  it('potrebno povprečje pripelje do cilja', () => { const s = state(both(0, 3), plan.dates[5]).ex.pushups; expect(750 + s.todayTarget + s.neededPerDay * 94).toBeGreaterThanOrEqual(43000) })
})
it('stanje dneva', () => {
  const t = totalsByDate([...both(0, 1), set(plan.dates[1], 250), set(plan.dates[3], 20)]), st = (i: number) => dayStatus(C, plan, t, i, plan.dates[3])
  expect([0, 1, 2, 3, 4].map(st)).toEqual(['done', 'partial', 'missed', 'today', 'future'])
})
describe('delilec dneva', () => {
  it('12 × 50', () => expect(divide(600, 12)).toEqual(Array(12).fill(50)))
  it('vsota je vedno cilj', () => { for (const t of [0, 7, 250, 333, 610]) for (const k of [1, 3, 10, 12, 24]) expect(sum(divide(t, k))).toBe(t) })
  it('po urah', () => { const r = splitDay({ pushups: 600, squats: 300 }, { mode: 'hours', count: 1, from: 8, to: 19 }, 10); expect(r).toHaveLength(12); expect(r[0]).toMatchObject({ label: '08:00', amount: { pushups: 50, squats: 25 } }); expect(r.filter((x) => x.due)).toHaveLength(3); expect(r[11].upTo).toEqual({ pushups: 600, squats: 300 }) })
})
it('ista serija ne šteje dvakrat, mejnik se ne ponovi', () => {
  const s = set(C.start, 4300); expect(totalsByDate([s, { ...s }]).get(C.start)!.pushups).toBe(4300)
  const d = { ...emptyData(), sets: [s], config: { ...emptyData().config, challenge: C } }, st = state([s], C.start), m = newMarks(d, st)
  expect(m).toHaveLength(1); expect(newMarks({ ...d, marks: m }, st)).toHaveLength(0)
})
describe('podatki', () => {
  const old = { id: 'w1', date: '2026-12-23', createdAt: '2026-12-23T08:00:00Z', source: 'manual', note: 'x', entries: [{ exercise: 'pushups', sets: [20, 15] }, { exercise: 'squats', sets: [30] }, { exercise: 'pullups', sets: [5] }] }
  it('sklece in počepi iz prejšnje različice se prenesejo', async () => {
    await new Promise<void>((ok, no) => {
      const q = indexedDB.open('stara', 3)
      q.onupgradeneeded = () => { const d = q.result; for (const [s, k] of [['workouts', 'id'], ['days', 'date'], ['measurements', 'id'], ['goals', 'id'], ['milestones', 'id'], ['unlocks', 'achievementId']]) d.createObjectStore(s, { keyPath: k }); d.createObjectStore('settings') }
      q.onsuccess = () => { const t = q.result.transaction('workouts', 'readwrite'); t.objectStore('workouts').put(old); t.oncomplete = () => { q.result.close(); ok() } }; q.onerror = no
    })
    const d = await (await openRepository('stara')).load()
    expect(d.sets.map((s) => [s.exercise, s.reps])).toEqual([['pushups', 20], ['pushups', 15], ['squats', 30]]); expect(d.config.challenge).toBeNull()
    expect(normalizeConfig({ challenge: { ...C, count: undefined as never } }).challenge!.count).toBe('all')
  })
  it('shranjeno preživi ponovno odprtje', async () => {
    const r = await openRepository('nova'); await r.put('sets', [set(C.start, 25)]); await r.saveConfig({ ...emptyData().config, challenge: C })
    const d = await (await openRepository('nova')).load(); expect(d.sets).toHaveLength(1); expect(d.config.challenge).toEqual(C)
  })
  it('varnostna kopija, tudi stara', () => {
    const d = { ...emptyData(), sets: [set(C.start, 25)] }
    expect(mergeBackup(d, exportData(d)).sets).toHaveLength(1)
    expect(mergeBackup(d, JSON.stringify({ app: 'perun', format: 1, data: { workouts: [old] } })).sets).toHaveLength(4)
    expect(() => mergeBackup(d, '{}')).toThrow()
  })
})

import { slotHours, slots } from '../src/remind/slots'
describe('obvestila', () => {
  const D = (split: object, sets: SetEntry[] = []) => { const d = emptyData(); d.config = normalizeConfig({ challenge: C, split: split as any }); d.sets = sets; return d }, day = plan.dates[2], at = (h: number, m = 0) => { const [y, mo, dd] = day.split('-').map(Number); return new Date(y, mo - 1, dd, h, m) }
  it('po urah: vsaka ura do konca, koliko narediti in koliko manjka', () => {
    const l = slots(D({ mode: 'hours', from: 8, to: 12, count: 10 }), at(9, 20), day), t = l.filter((s) => s.at < at(24).getTime() / 1000)
    expect(t.map((s) => new Date(s.at * 1000).getHours())).toEqual([10, 11, 12]); expect(t[0].title).toBe('Čas za serijo: 150 sklec in 150 počepov'); expect(t[0].body).toBe('Do današnjega cilja manjka še 250 sklec in 250 počepov.')
    expect(l).toHaveLength(3 + 5 + 5)
  })
  it('kdor je pred razporedom, to izve', () => expect(slots(D({ mode: 'hours', from: 8, to: 12, count: 10 }, [set(day, 200), set(day, 200, 'squats')]), at(9, 20), day)[0]).toMatchObject({ title: 'Si pred razporedom', body: 'Do današnjega cilja manjka še 50 sklec in 50 počepov.' }))
  it('po blokih: razmik in naslednji blok', () => {
    const d = D({ mode: 'blocks', from: 8, to: 19, count: 10, every: 3 }, [set(day, 50), set(day, 50, 'squats')])
    expect(slotHours(d)).toEqual([8, 11, 14, 17]); expect(slots(d, at(12), day)[0]).toMatchObject({ title: 'Danes še 200 sklec in 200 počepov', body: 'Opravljenih 2 od 10 blokov. Naslednji: 25 sklec in 25 počepov.' })
  })
  it('opravljen dan nima opomnikov, jutri pridejo', () => { const l = slots(D({ mode: 'hours', from: 8, to: 19, count: 10 }, both(2, 3)), at(9), day); expect(new Date(l[0].at * 1000).getDate()).toBe(at(9).getDate() + 1) })
  it('po koncu izziva jih ni več', () => expect(slots(D({ mode: 'hours', from: 8, to: 9, count: 10 }), new Date(2027, 3, 14, 12), C.start && '2027-04-14')).toEqual([]))
})
