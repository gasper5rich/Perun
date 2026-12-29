import { addDays, daysBetween, fromKey } from '../domain/dates'
import { exWord, num } from '../domain/labels'
import { active, buildPlan, computeState, splitCount, splitDay, totalsByDate } from '../domain/plan'
import type { AppData, Exercise } from '../domain/types'

/** Opomnik: čas v sekundah in besedilo, ki ga telefon pokaže. Besedilo nikoli ne zapusti naprave. */
export interface Slot { at: number; title: string; body: string }
export const HORIZON_DAYS = 3 // storitev sprejme največ tri dni vnaprej

/** Ure, ob katerih pride opomnik: pri razporedu po urah vsako uro, pri blokih na izbran razmik. */
export function slotHours(d: AppData): number[] {
  const s = d.config.split, step = s.mode === 'hours' ? 1 : Math.max(1, s.every ?? 2), out: number[] = []
  for (let h = s.from; h <= s.to; h += step) out.push(h)
  return out
}
/** Opomniki od `now` naprej. Upoštevajo današnje serije; dan, ki je že opravljen, jih nima. */
export function slots(d: AppData, now: Date, today: string): Slot[] {
  const c = d.config.challenge
  if (!c) return []
  const plan = buildPlan(c), totals = totalsByDate(d.sets), on = active(c), s = d.config.split, out: Slot[] = [], sec = now.getTime() / 1000
  const say = (f: (e: Exercise) => number) => on.filter((e) => f(e) > 0).map((e) => `${num(f(e))} ${exWord(e, f(e))}`).join(' in ')
  for (let k = 0; k < HORIZON_DAYS; k++) {
    const day = addDays(today, k), i = daysBetween(c.start, day)
    if (i < 0 || i >= c.days) continue
    const st = computeState(c, plan, totals, day, d.config.catchUp), left = (e: Exercise) => Math.max(0, st.ex[e].todayTarget - st.ex[e].today)
    if (!on.some((e) => left(e) > 0)) continue
    const target = { pushups: on.includes('pushups') ? st.ex.pushups.todayTarget : 0, squats: on.includes('squats') ? st.ex.squats.todayTarget : 0 }
    for (const h of slotHours(d)) {
      const t = fromKey(day); t.setHours(h, 0, 0, 0)
      const at = Math.round(t.getTime() / 1000)
      if (at < sec + 30 || at > sec + 71 * 3600) continue
      const rows = splitDay(target, s, h)
      if (s.mode === 'hours') {
        const row = rows.filter((r) => r.due).pop(), need = (e: Exercise) => Math.max(0, (row?.upTo[e] ?? 0) - st.ex[e].today)
        out.push({ at, title: on.some((e) => need(e) > 0) ? `Čas za serijo: ${say(need)}` : 'Si pred razporedom', body: `Do današnjega cilja manjka še ${say(left)}.` })
      } else {
        const done = rows.filter((r) => on.every((e) => st.ex[e].today >= r.upTo[e])).length, next = rows.find((r) => on.some((e) => st.ex[e].today < r.upTo[e]))
        out.push({ at, title: `Danes še ${say(left)}`, body: `Opravljenih ${done} od ${splitCount(s)} blokov.${next ? ` Naslednji: ${say((e) => Math.max(0, Math.min(next.amount[e], next.upTo[e] - st.ex[e].today)))}.` : ''}` })
      }
    }
  }
  return out
}
