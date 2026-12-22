import 'fake-indexeddb/auto'
import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { ACHIEVEMENTS } from '../src/data/achievements'
import { ENTITIES, entityById } from '../src/data/entities'
import { SOURCES } from '../src/data/sources'
import { addDays, weekStart } from '../src/domain/dates'
import { achievementViews, evaluate } from '../src/domain/engine'
import { computeStats } from '../src/domain/stats'
import type { AppData, Workout } from '../src/domain/types'
import { emptyData, openRepository } from '../src/storage/db'
import { exportData, importWorkouts, mergeBackup } from '../src/storage/transfer'

const NOW = '2026-12-22'
let n = 0
const w = (o: Partial<Workout> = {}): Workout => ({ id: `w${++n}`, date: NOW, createdAt: `2026-01-01T00:00:${String(n % 60).padStart(2, '0')}`, updatedAt: '', type: 'strength', entries: [], distanceKm: 0, minutes: 20, note: '', source: 'manual', ...o })
const reps = (k: number, exercise: any = 'pushups', o: Partial<Workout> = {}) => w({ entries: [{ exercise, sets: [k] }], ...o })
const data = (o: Partial<AppData> = {}): AppData => ({ ...emptyData(), ...o })
const got = (d: AppData) => evaluate(d, NOW).unlocks.map((u) => u.achievementId)
const many = (k: number, f: (i: number) => Workout) => Array.from({ length: k }, (_, i) => f(i))
const spread = (k: number) => many(k, (i) => w({ date: addDays(NOW, -i * 9) }))

describe('pogoji odklepanja: tik pod mejo in na meji', () => {
  const edge = (id: string, below: AppData, at: AppData) => it(id, () => { expect(got(below)).not.toContain(id); expect(got(at)).toContain(id) })
  const total: [string, number][] = [['prva-iskra', 100], ['perunov-grom', 1000], ['velesovo-obilje', 10000], ['zlati-idol', 50000]]
  for (const [id, t] of total) edge(id, data({ workouts: [reps(t - 1)] }), data({ workouts: [reps(t - 60), reps(60, 'squats')] }))
  const count: [string, number][] = [['prvi-kumir', 1], ['prva-preja', 7], ['mokosina-nit', 30], ['pristan-wolin', 50], ['khorsova-pot', 60], ['svarogova-kovacnica', 90]]
  for (const [id, t] of count) edge(id, data({ workouts: spread(t - 1) }), data({ workouts: spread(t) }))
  edge('srebrna-glava', data({ workouts: [reps(499), reps(900, 'squats')] }), data({ workouts: [reps(500)] }))
  edge('zlati-brki', data({ workouts: [reps(499, 'squats'), reps(900)] }), data({ workouts: [reps(500, 'squats')] }))
  edge('simarglova-uganka', data({ workouts: [reps(4999), reps(4999, 'squats'), reps(9000, 'otherStrength')] }), data({ workouts: [reps(5000, 'pullups')] }))
  const km = (k: number, type: any = 'run') => w({ type, distanceKm: k })
  edge('prvi-veter', data({ workouts: [km(0.9)] }), data({ workouts: [km(1)] }))
  edge('stribogovi-vnuki', data({ workouts: [km(99.9)] }), data({ workouts: [km(40), km(40, 'walk'), km(20, 'ride')] }))
  edge('trije-grici', data({ workouts: [km(249)] }), data({ workouts: [km(250)] }))
  edge('stirje-obrazi', data({ workouts: [w(), w({ type: 'run' }), w({ type: 'walk' })] }), data({ workouts: [w(), w({ type: 'run' }), w({ type: 'walk' }), w({ type: 'mobility' })] }))
  const marks = (k: number) => Array.from({ length: k }, (_, i) => ({ date: addDays(NOW, -i), kind: 'rest' as const }))
  edge('dazbogov-dan', data({ days: marks(29) }), data({ days: marks(29), measurements: [{ id: 'm', date: addDays(NOW, -50), metric: 'waist', value: 90 }] }))
  edge('polni-krog', data({ workouts: many(11, () => w()) }), data({ workouts: many(12, () => w()) }))
  const rec = (k: number) => data({ workouts: many(k + 1, (i) => reps(10 + i, 'pushups', { date: addDays(NOW, i - 40) })) })
  edge('prekovani-rekord', rec(4), rec(5))
  edge('svetel-teden', data({ workouts: [w({ date: weekStart(NOW) }), w({ date: addDays(weekStart(NOW), -1) }), w()] }), data({ workouts: [w({ date: weekStart(NOW) }), w(), w()] }))
  /** `len` = izbrana dolžina, `days` = zabeleženi dnevi, `train` = treningi */
  const prog = (len: number, days: number, train: number, past: AppData['settings']['pastPrograms'] = []) => {
    const start = addDays(NOW, -(days - 1))
    return data({ settings: { weeklyTarget: 0, program: { startDate: start, days: len }, pastPrograms: past }, workouts: many(train, (i) => w({ date: addDays(start, i) })), days: Array.from({ length: days - train }, (_, i) => ({ date: addDays(start, train + i), kind: i % 5 ? 'rest' as const : 'illness' as const })) })
  }
  edge('straza-arkone', prog(30, 29, 20), prog(30, 30, 12))
  edge('svantovitov-rog', prog(120, 89, 60), prog(120, 90, 60))
  it('dolžina programa je prosta', () => { for (const len of [30, 45, 90, 180, 365]) { expect(got(prog(len, len - 1, len - 1))).not.toContain('straza-arkone'); expect(got(prog(len, len, len))).toContain('straza-arkone') } })
  it('sam počitek programa ne zaključi', () => expect(got(prog(30, 30, 11))).not.toContain('straza-arkone'))
  it('kratek program se zaključi, legendarnega dosežka pa ne odklene', () => { const r = evaluate(prog(7, 7, 7), NOW); expect(r.milestones.some((m) => m.kind === 'program' && m.days === 7)).toBe(true); expect(r.unlocks.map((u) => u.achievementId)).not.toContain('straza-arkone') })
  it('dnevi iz več krajših programov se seštejejo', () => {
    const past = { startDate: addDays(NOW, -200), endDate: addDays(NOW, -150), days: 60 }
    const d = prog(60, 50, 50, [past]); d.days.push(...Array.from({ length: 40 }, (_, i) => ({ date: addDays(past.startDate, i), kind: 'rest' as const })))
    expect(got(d)).toContain('svantovitov-rog')
  })
  const goals: AppData['goals'] = [
    { id: 'g1', category: 'strength', createdAt: '2026-01-01', exercise: 'pushups', target: 40 },
    { id: 'g2', category: 'endurance', createdAt: '2026-01-01', distance: 'run', target: 10 },
    { id: 'g3', category: 'transformation', createdAt: '2026-01-01', metric: 'waist', direction: 'down', target: 88 }]
  const m = (value: number) => [{ id: 'x', date: NOW, metric: 'waist' as const, value }]
  edge('triglavova-trojnost', data({ goals, workouts: [reps(40), km(10)], measurements: m(88.5) }), data({ goals, workouts: [reps(40), km(10)], measurements: m(88) }))
})
it('vsak dosežek ima test na meji', () => {
  const src = readFileSync('tests/engine.test.ts', 'utf8')
  for (const a of ACHIEVEMENTS) expect(src.includes(`'${a.id}'`), a.id).toBe(true)
})

describe('zaščite', () => {
  it('isti trening se ne šteje dvakrat', () => {
    const a = reps(60, 'pushups', { id: 'isti' })
    expect(computeStats(data({ workouts: [a, { ...a }] }), NOW)).toMatchObject({ workouts: 1, totalReps: 60 })
  })
  it('ista Garmin aktivnost se ne uvozi in ne šteje dvakrat', () => {
    const g = () => w({ source: 'garmin', externalId: '77', type: 'run', distanceKm: 5 })
    expect(importWorkouts([g()], [g(), g()])).toHaveLength(0)
    expect(importWorkouts([], [g(), g()])).toHaveLength(1)
    expect(computeStats(data({ workouts: [g(), g()] }), NOW).distanceKm).toBe(5)
  })
  it('simulirani, prihodnji, prazni in neveljavni zapisi ne štejejo', () => {
    expect(got(data({ workouts: [reps(99999, 'pushups', { source: 'simulated' }), reps(99999, 'pushups', { date: '2027-01-01' }), w({ minutes: 0 }), reps(-5, 'pushups', { minutes: 0 }), reps(NaN, 'pushups', { minutes: 0 })] }))).toEqual([])
  })
  it('že odklenjen dosežek se ne podvoji', () => {
    const d = data({ workouts: [reps(1000)] }); const first = evaluate(d, NOW)
    expect(evaluate({ ...d, ...{ unlocks: first.unlocks, milestones: first.milestones } }, NOW)).toEqual({ milestones: [], unlocks: [] })
  })
  it('dosežek ostane po izbrisu treningov in spremembi ciljev', () => {
    const d = data({ workouts: [reps(1000), w(), w()] }); const r = evaluate(d, NOW)
    const later = data({ unlocks: r.unlocks, milestones: r.milestones, settings: { weeklyTarget: 7, program: null, pastPrograms: [] } })
    const v = achievementViews(computeStats(later, NOW), later.unlocks)
    for (const id of ['perunov-grom', 'svetel-teden']) expect(v.find((a) => a.id === id)).toMatchObject({ isUnlocked: true, ratio: 1 })
  })
})

describe('shramba', () => {
  it('podatki preživijo ponovno odprtje, prvi datum odklepa obvelja', async () => {
    const r = await openRepository('t1')
    await r.put('workouts', [reps(10, 'pushups', { id: 'a' })]); await r.put('workouts', [reps(12, 'pushups', { id: 'a' })])
    await r.put('unlocks', [{ achievementId: 'x', unlockedAt: '1' }]); await r.put('unlocks', [{ achievementId: 'x', unlockedAt: '2' }])
    await r.saveSettings({ weeklyTarget: 5, program: null, pastPrograms: [] })
    const d = await (await openRepository('t1')).load()
    expect(d.workouts).toHaveLength(1); expect(d.workouts[0].entries[0].sets).toEqual([12])
    expect(d.unlocks).toEqual([{ achievementId: 'x', unlockedAt: '1' }]); expect(d.settings.weeklyTarget).toBe(5)
  })
  it('migracija z v1 ohrani treninge', async () => {
    await new Promise<void>((ok, no) => {
      const q = indexedDB.open('t2', 1)
      q.onupgradeneeded = () => { const d = q.result; for (const [s, k] of [['workouts', 'id'], ['days', 'date'], ['measurements', 'id'], ['goals', 'id']]) d.createObjectStore(s, { keyPath: k }); d.createObjectStore('settings') }
      q.onsuccess = () => { const t = q.result.transaction('workouts', 'readwrite'); t.objectStore('workouts').put(reps(33, 'pushups', { id: 'star' })); t.oncomplete = () => { q.result.close(); ok() } }
      q.onerror = no
    })
    const d = await (await openRepository('t2')).load()
    expect(d.workouts[0].id).toBe('star'); expect(d.unlocks).toEqual([])
  })
  it('migracija z v2 ohrani začeti 90-dnevni program', async () => {
    await new Promise<void>((ok, no) => {
      const q = indexedDB.open('t3', 2)
      q.onupgradeneeded = () => { const d = q.result; for (const [s, k] of [['workouts', 'id'], ['days', 'date'], ['measurements', 'id'], ['goals', 'id'], ['milestones', 'id'], ['unlocks', 'achievementId']]) d.createObjectStore(s, { keyPath: k }); d.createObjectStore('settings').put({ weeklyTarget: 4, program: { startDate: '2026-12-22' } }, 'main') }
      q.onsuccess = () => { q.result.close(); ok() }; q.onerror = no
    })
    expect((await (await openRepository('t3')).load()).settings).toEqual({ weeklyTarget: 4, program: { startDate: '2026-12-22', days: 90 }, pastPrograms: [] })
  })
  it('varnostna kopija se združi brez podvajanja', () => {
    const d = data({ workouts: [reps(10)], unlocks: [{ achievementId: 'x', unlockedAt: '1' }] })
    const m = mergeBackup(d, exportData(d))
    expect(m.workouts).toHaveLength(1); expect(m.unlocks).toHaveLength(1)
    expect(() => mergeBackup(d, '{"a":1}')).toThrow()
  })
})

describe('Codex', () => {
  it('18 entitet: 10 + 3 + 5, z enoličnimi ID-ji', () => {
    expect(new Set(ENTITIES.map((e) => e.id)).size).toBe(18)
    expect(['pantheon', 'sanctuaries', 'relics'].map((c) => ENTITIES.filter((e) => e.category === c).length)).toEqual([10, 3, 5])
  })
  it('vsaka entiteta ima logotip, ilustracijo in miniaturo; nobena datoteka se ne ponovi', () => {
    const h = ENTITIES.flatMap((e) => [e.logoAsset, e.illustrationAsset, e.thumbnailAsset]).map((f) => { expect(existsSync(`public/${f}`), f).toBe(true); return createHash('md5').update(readFileSync(`public/${f}`)).digest('hex') })
    expect(new Set(h).size).toBe(54)
  })
  it('vsaka ima svoj opis, dejstva, odprta vprašanja in obstoječe vire', () => {
    expect(new Set(ENTITIES.flatMap((e) => e.fullDescription)).size).toBe(ENTITIES.flatMap((e) => e.fullDescription).length)
    for (const e of ENTITIES) {
      expect(e.fullDescription.length, e.id).toBeGreaterThanOrEqual(4)
      expect(e.knownFacts.length && e.probableInterpretations.length && e.disputedInterpretations.length, e.id).toBeTruthy()
      expect(e.primarySources.length && e.secondarySources.length, e.id).toBeTruthy()
      for (const s of [...e.primarySources, ...e.secondarySources, ...e.archaeologicalSources]) expect(SOURCES[s], s).toBeDefined()
    }
  })
  it('dosežki kažejo na obstoječe entitete, vsaka ima natanko en glavni dosežek', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length)
    for (const a of ACHIEVEMENTS) expect(entityById.get(a.entityId)?.category, a.id).toBe(a.collection)
    for (const e of ENTITIES) expect(ACHIEVEMENTS.filter((a) => a.entityId === e.id && a.main), e.id).toHaveLength(1)
  })
})
