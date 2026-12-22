/** Datumi so lokalni nizi YYYY-MM-DD; nikoli toISOString(), ker ta vrne UTC. */
export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => toKey(new Date())
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d) }
/** Ponedeljek tedna, v katerem je datum. */
export const weekStart = (k: string) => addDays(k, -((fromKey(k).getDay() + 6) % 7))
export const formatDate = (k: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  fromKey(k).toLocaleDateString('sl-SI', o)
