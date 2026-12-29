import type { ReactNode } from 'react'
import { fromKey, weekday } from '../domain/dates'

const NAMES = ['Januar', 'Februar', 'Marec', 'April', 'Maj', 'Junij', 'Julij', 'Avgust', 'September', 'Oktober', 'November', 'December']
/** Pravi koledar od prvega do zadnjega dne izziva; število mesecev in tednov sledi datumom. */
export function Months({ dates, cell, compact }: { dates: string[]; cell: (i: number, day: number) => ReactNode; compact?: boolean }) {
  const months: { key: string; from: number; to: number }[] = []
  dates.forEach((d, i) => { const key = d.slice(0, 7), m = months[months.length - 1]; if (m?.key === key) m.to = i; else months.push({ key, from: i, to: i }) })
  return (
    <div className={compact ? 'months compact' : 'months'}>{months.map((m) => {
      const [y, mo] = m.key.split('-').map(Number), length = new Date(y, mo, 0).getDate(), a = fromKey(dates[m.from]).getDate(), b = fromKey(dates[m.to]).getDate()
      // tedni brez dni izziva se izpustijo
      const lead = weekday(`${m.key}-01`), first = Math.max(1, a - weekday(dates[m.from])), end = Math.min(length, b + 6 - weekday(dates[m.to]))
      return <div key={m.key} className="month" role="group" aria-label={`${NAMES[mo - 1]} ${y}`}><h3>{NAMES[mo - 1]} <span>{y}</span></h3>
        <div className="month-days">{['P', 'T', 'S', 'Č', 'P', 'S', 'N'].map((l, k) => <small key={k} aria-hidden="true">{l}</small>)}
          {Array.from({ length: end - first + 1 }, (_, k) => first + k).map((d) => <div key={d} style={d === 1 ? { gridColumnStart: lead + 1 } : undefined}>{d >= a && d <= b ? cell(m.from + d - a, d) : <span className="out">{d}</span>}</div>)}</div></div>
    })}</div>
  )
}
