import type { Achievement, Rarity, UnlockCondition } from '../domain/types'

/**
 * Osrednja konfiguracija dosežkov. Pogoje, cilje in redkost spreminjaš samo tukaj.
 * Nov dosežek = nova vrstica z obstoječim entityId.
 */
const a = (
  id: string, entityId: string, collection: Achievement['collection'], name: string, unlockCondition: UnlockCondition,
  targetValue: number, unit: string, rarity: Rarity, description: string, message: string, main = true,
): Achievement => ({ id, slug: id, entityId, collection, name, unlockCondition, progressType: unlockCondition.type, targetValue, unit, rarity, description, message, main })

export const ACHIEVEMENTS: Achievement[] = [
  // PANTEON
  a('perunov-grom', 'perun', 'pantheon', 'Perunov grom', { type: 'totalReps' }, 1000, 'ponovitev', 'rare', '1.000 skupnih ponovitev', 'Tisoč ponovitev. Tisoč odločitev, da nadaljuješ. Tvoja kronika moči se nadaljuje.'),
  a('velesovo-obilje', 'veles', 'pantheon', 'Velesovo obilje', { type: 'totalReps' }, 10000, 'ponovitev', 'epic', '10.000 skupnih ponovitev', 'Čreda raste po eno glavo naenkrat. Tvoja moč po eno ponovitev.'),
  a('mokosina-nit', 'mokos', 'pantheon', 'Mokošina nit', { type: 'workouts' }, 30, 'treningov', 'epic', '30 zaključenih treningov', 'Trideset niti, ena tkanina. Navada je stkana.'),
  a('dazbogov-dan', 'dazbog', 'pantheon', 'Dažbogov dan', { type: 'trackedDays' }, 30, 'dni', 'epic', '30 dni spremljanja napredka', 'Trideset dni si pogledal resnici v oči in jo zapisal.'),
  a('stribogovi-vnuki', 'stribog', 'pantheon', 'Stribogovi vnuki', { type: 'distanceKm' }, 100, 'km', 'rare', '100 km hoje, teka ali kolesarjenja', 'Sto kilometrov z vetrom in proti njemu.'),
  a('khorsova-pot', 'khors', 'pantheon', 'Khorsova pot', { type: 'workouts' }, 60, 'treningov', 'epic', '60 zaključenih treningov', 'Šestdesetkrat si prečkal pot do konca. Krog se sklepa.'),
  a('simarglova-uganka', 'simargl', 'pantheon', 'Simarglova uganka', { type: 'bestDisciplineReps' }, 5000, 'ponovitev', 'epic', '5.000 ponovitev v eni sami vaji', 'Ena vaja, pet tisoč odgovorov na isto vprašanje.'),
  a('svarogova-kovacnica', 'svarog', 'pantheon', 'Svarogova kovačnica', { type: 'workouts' }, 90, 'treningov', 'epic', '90 zaključenih treningov', 'Devetdesetkrat si stopil k nakovalu. Kovina te že pozna.'),
  a('svantovitov-rog', 'svantovit', 'pantheon', 'Svantovitov rog', { type: 'programDays' }, 90, 'dni', 'legendary', '90 zabeleženih dni v tvojih programih, v enem ali v več krajših', 'Rog je poln. Devetdeset dni je dalo svojo letino.'),
  a('triglavova-trojnost', 'triglav', 'pantheon', 'Triglavova trojnost', { type: 'goalCategories' }, 3, 'cilji', 'legendary', 'Doseženi trije osebni cilji: moč, vzdržljivost in telesna preobrazba', 'Moč, vzdržljivost, preobrazba. Trije obrazi iste volje.'),
  // SVETIŠČA
  a('straza-arkone', 'arkona', 'sanctuaries', 'Straža Arkone', { type: 'programDone' }, 1, 'program', 'legendary', 'Zaključen program, dolg vsaj 30 dni', 'Dolžino straže si določil sam. In vzdržal si do konca.'),
  a('pristan-wolin', 'wolin', 'sanctuaries', 'Pristan Wolin', { type: 'workouts' }, 50, 'treningov', 'epic', '50 zaključenih treningov', 'Petdeset prihodov v pristan. Vsak te je pripeljal malo dlje.'),
  a('trije-grici', 'szczecin', 'sanctuaries', 'Trije griči', { type: 'distanceKm' }, 250, 'km', 'epic', '250 km hoje, teka ali kolesarjenja', 'Pot čez tri griče je za teboj. Razgled je zaslužen.'),
  // RELIKVIJE
  a('prvi-kumir', 'kumir', 'relics', 'Prvi kumir', { type: 'workouts' }, 1, 'trening', 'common', 'Prvi opravljeni trening', 'Prvi rez v les. Od tu naprej kipariš ti.'),
  a('srebrna-glava', 'srebrna-glava', 'relics', 'Srebrna glava', { type: 'exerciseReps', exercise: 'pushups' }, 500, 'sklec', 'rare', '500 sklec', 'Petsto sklec. Srebro se sveti, ker si ga zdrgnil do sijaja.'),
  a('zlati-brki', 'zlati-brki', 'relics', 'Zlati brki', { type: 'exerciseReps', exercise: 'squats' }, 500, 'počepov', 'rare', '500 počepov', 'Petsto počepov. Brke si prislužil z nogami.'),
  a('stirje-obrazi', 'stirje-obrazi', 'relics', 'Štirje obrazi', { type: 'workoutTypes' }, 4, 'vrste', 'rare', 'Štiri različne vrste treninga', 'Štiri strani neba, štiri načini, kako biti močan.'),
  a('zlati-idol', 'zlati-idol', 'relics', 'Zlati idol', { type: 'totalReps' }, 50000, 'ponovitev', 'legendary', '50.000 skupnih ponovitev', 'Petdeset tisoč. Zlato, ki ga nihče ne more skriti v drevo.'),
  // SPREMLJEVALNI
  a('prva-iskra', 'perun', 'pantheon', 'Prva iskra', { type: 'totalReps' }, 100, 'ponovitev', 'common', '100 skupnih ponovitev', 'Sto ponovitev. Pred gromom vedno pride iskra.', false),
  a('prvi-veter', 'stribog', 'pantheon', 'Prvi veter', { type: 'distanceKm' }, 1, 'km', 'common', 'Prvi zabeleženi kilometer', 'Prvi kilometer. Zrak se je premaknil.', false),
  a('prva-preja', 'mokos', 'pantheon', 'Prva preja', { type: 'workouts' }, 7, 'treningov', 'rare', '7 zaključenih treningov', 'Sedem treningov. Nit drži.', false),
  a('svetel-teden', 'dazbog', 'pantheon', 'Svetel teden', { type: 'weeklyGoals' }, 1, 'teden', 'rare', 'Prvi doseženi tedenski cilj', 'Teden, kot si si ga zamislil.', false),
  a('polni-krog', 'khors', 'pantheon', 'Polni krog', { type: 'monthWorkouts' }, 12, 'treningov', 'epic', '12 treningov v enem koledarskem mesecu', 'Od mlaja do mlaja, dvanajstkrat na nogah.', false),
  a('prekovani-rekord', 'svarog', 'pantheon', 'Prekovani rekord', { type: 'personalRecords' }, 5, 'rekordov', 'rare', '5 izboljšanih osebnih rekordov', 'Pet starih mej je šlo nazaj v ogenj.', false),
]

export const RARITY: Record<Rarity, { label: string; numeral: string }> = {
  common: { label: 'Običajen', numeral: 'I' },
  rare: { label: 'Redek', numeral: 'II' },
  epic: { label: 'Epic', numeral: 'III' },
  legendary: { label: 'Legendarno', numeral: 'IV' },
}
/**
 * Pravila programa. Dolžino izbere uporabnik; počitek in bolezen štejeta kot zabeležen dan.
 * `workoutShare` je delež dni s treningom, brez katerega se program ne zaključi.
 * Krajši programi od `awardFrom` štejejo v skupne dni, ne odklenejo pa legendarnega dosežka.
 */
export const PROGRAM = { options: [14, 30, 60, 90, 180], min: 7, max: 365, awardFrom: 30, workoutShare: 0.4 }
export const workoutsNeeded = (days: number) => Math.ceil(days * PROGRAM.workoutShare)
