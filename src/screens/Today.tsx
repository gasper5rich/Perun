import { useState } from 'react'
import { entityById } from '../data/entities'
import { addDays, formatDate, today, weekStart } from '../domain/dates'
import { EXERCISES, TYPES, daysWord, num, repsWord, workoutsWord } from '../domain/labels'
import { repsOf } from '../domain/stats'
import type { AchievementView, Workout } from '../domain/types'
import { useStore } from '../storage/store'
import { Bar, Icon, ICONS, Logo } from '../ui/parts'
import { Program } from '../ui/Program'

export const left = (a: AchievementView) => {
  const v = Math.max(0, a.targetValue - a.current)
  return `Še ${num(v, 1)} ${a.unit === 'ponovitev' ? repsWord(v) : a.unit === 'treningov' ? workoutsWord(v) : a.unit === 'dni' ? daysWord(v) : a.unit}`
}
export const describe = (w: Workout) =>
  w.type === 'strength' ? w.entries.map((e) => `${EXERCISES[e.exercise]} ${e.sets.join(', ')}`).join('; ')
    : [w.distanceKm ? `${num(w.distanceKm, 2)} km` : '', w.minutes ? `${w.minutes} min` : ''].filter(Boolean).join(', ')

export function Today({ onLog, onCount, onEdit }: { onLog: () => void; onCount: () => void; onEdit: (w: Workout) => void }) {
  const { data, stats, achievements, markDay, removeWorkout } = useStore()
  const [confirm, setConfirm] = useState('')
  const [all, setAll] = useState(false)
  const now = today(), start = weekStart(now)
  const next = [...achievements].filter((a) => !a.isUnlocked && (!a.progressType.startsWith('program') || stats.program.active)).sort((a, b) => b.ratio - a.ratio || a.targetValue - b.targetValue)[0]
  const hero = !stats.workouts ? achievements.find((a) => a.id === 'prvi-kumir' && !a.isUnlocked) ?? next : next
  const e = hero && entityById.get(hero.entityId)!
  const target = data.settings.weeklyTarget
  const mark = data.days.find((d) => d.date === now)
  const trained = data.workouts.some((w) => w.date === now)
  const recent = [...data.workouts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  return (
    <>
      {hero && e ? (
        <section className="hero">
          <img src={e.illustrationAsset} alt={`Ilustracija: ${e.name}`} />
          <div className="hero-text">
            <Logo e={e} size={72} />
            <p>{stats.workouts ? 'Najbližji dosežek' : 'Tvoja kronika se začne tukaj'}</p>
            <h1><a href={`#codex-${e.id}`}>{hero.name}</a></h1>
            <p className="hero-left">{stats.workouts ? left(hero) : hero.description}</p>
            <Bar v={hero.ratio} label={`Napredek: ${hero.name}`} />
            <div className="hero-act"><button className="btn primary" onClick={onLog}>Zabeleži trening</button><button className="btn" onClick={onCount}><Icon d={ICONS.camera} />Štej samodejno</button></div>
          </div>
        </section>
      ) : <section className="band"><h1>Vsi dosežki so odklenjeni</h1><div className="hero-act"><button className="btn primary" onClick={onLog}>Zabeleži trening</button><button className="btn" onClick={onCount}><Icon d={ICONS.camera} />Štej samodejno</button></div></section>}

      <section className="band">
        <div className="head"><h2>Ta teden</h2><p>{stats.weekWorkouts} od {target} {target === 1 ? 'treninga' : 'treningov'}</p></div>
        <ol className="week">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(start, i), n = data.workouts.filter((w) => w.date === d).length, m = data.days.find((x) => x.date === d)
            const what = n ? `${n} ${workoutsWord(n)}` : m ? (m.kind === 'rest' ? 'počitek' : 'bolezen') : d > now ? '' : 'brez zapisa'
            return <li key={d} className={`${n ? 'done' : m ? 'rest' : ''} ${d === now ? 'now' : ''}`} aria-label={`${formatDate(d, { weekday: 'long' })}: ${what}`}><span>{['P', 'T', 'S', 'Č', 'P', 'S', 'N'][i]}</span><i>{n > 1 ? n : ''}</i></li>
          })}
        </ol>
        {!trained && <div className="rest-row">
          {mark ? <><p>Danes: {mark.kind === 'rest' ? 'počitek' : 'bolezen'}. Dan je zabeležen, dosežki ostanejo.</p><button className="link" onClick={() => void markDay(null, now)}>Prekliči</button></>
            : <><p>Danes ne treniraš?</p><button className="btn small" onClick={() => void markDay({ date: now, kind: 'rest' }, now)}>Počitek</button><button className="btn small" onClick={() => void markDay({ date: now, kind: 'illness' }, now)}>Bolezen</button></>}
        </div>}
      </section>

      <Program />

      <section className="band">
        <div className="head"><h2>Zadnji treningi</h2>{stats.workouts > 0 && <p>{num(stats.workouts)} skupaj</p>}</div>
        {recent.length === 0 && <p className="muted">Ko zaključiš prvi trening, se pojavi tukaj.</p>}
        <ul className="log">
          {recent.slice(0, all ? undefined : 5).map((w) => (
            <li key={w.id}>
              <div><b>{TYPES[w.type]}</b> <span className="muted">{formatDate(w.date, { day: 'numeric', month: 'long' })}</span><p>{describe(w)}{w.note && <em> {w.note}</em>}</p></div>
              {w.type === 'strength' && <strong>{num(repsOf(w))}</strong>}
              <div className="log-act">
                {confirm === w.id ? <><button className="link danger" onClick={() => { void removeWorkout(w.id); setConfirm('') }}>Izbriši trening</button><button className="link" onClick={() => setConfirm('')}>Obdrži</button></>
                  : <><button className="link" onClick={() => onEdit(w)}>Uredi</button><button className="link" onClick={() => setConfirm(w.id)}>Izbriši</button></>}
              </div>
            </li>
          ))}
        </ul>
        {recent.length > 5 && !all && <button className="btn small" onClick={() => setAll(true)}>Pokaži vse</button>}
      </section>
    </>
  )
}
