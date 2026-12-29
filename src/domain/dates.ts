/** Datumi so lokalni nizi YYYY-MM-DD; nikoli toISOString(), ker ta vrne UTC. */
export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => toKey(new Date())
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d) }
/** Ponedeljek tedna, v katerem je datum. */
export const weekStart = (k: string) => addDays(k, -((fromKey(k).getDay() + 6) % 7))
const MONTHS = ['januarja', 'februarja', 'marca', 'aprila', 'maja', 'junija', 'julija', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra']
const DAYS = ['nedelja', 'ponedeljek', 'torek', 'sreda', 'četrtek', 'petek', 'sobota']
/** Zapis v rodilniku (14. aprila 2027), ki ga brskalniki v slovenščini ne dajo zanesljivo. */
export const formatDate = (k: string, o: { weekday?: boolean; year?: boolean } = { year: true }) => {
  const d = fromKey(k)
  return `${o.weekday ? `${DAYS[d.getDay()]}, ` : ''}${d.getDate()}. ${MONTHS[d.getMonth()]}${o.year ? ` ${d.getFullYear()}` : ''}`
}
export const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 864e5)
export const short = (k: string) => { const d = fromKey(k); return `${d.getDate()}. ${d.getMonth() + 1}.` }
export const weekday = (k: string) => (fromKey(k).getDay() + 6) % 7
