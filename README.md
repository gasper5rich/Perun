# PERUN

Izziv v sklecah in počepih: skupni cilj, progresivna lestvica po dnevih, hitro beleženje, samodejno štetje, koledar, kettlebell in grafi. React, TypeScript, Vite, IndexedDB, PWA. Deluje brez strežnika in brez povezave.

    npm install
    npm run dev
    npm test
    npm run build

- `src/domain/plan.ts`: lestvica, plus in minus, dodatek za zaostanek, delilec dneva, mejniki
- `src/domain/labels.ts`: različice vaj, hitre opombe in kettlebell vaje
- `src/storage/`: IndexedDB z migracijami, varnostna kopija
- `src/counting/`: samodejno štetje; `public/vision/` vsebuje MediaPipe (Google, Apache 2.0). Slika ostane v napravi, pravilo CSP prepreči pošiljanje statistike.
- Objava: vsak push na `main` zažene teste in objavi stran na GitHub Pages.

Prejšnja različica s knjižnico je v zgodovini repozitorija, commit f67458f.

- `src/ui/Months.tsx`: koledar po mesecih za poljuben začetek in trajanje (1 do 1000 dni); dolžina stopnice je v `blockSize`.
- `src/storage/photos.ts`: slike pred, med in po izzivu; ostanejo samo v napravi in niso v besedilni varnostni kopiji.
- `public/art/`: kip v treh barvah, nevihta in kettlebell, vse izrisano za to aplikacijo.
- `public/art/vaje/`: gibljive slike sklec in vaj s kettlebellom (`src/ui/Moves.tsx`), izrisane za to aplikacijo.

## Zasnova zaslonov

- **Danes** (`src/screens/Today.tsx`): kip, današnji cilj, »Štej« in »Vpiši«. Razpored, plus in minus ter serije so v spodnjih oknih (`src/ui/DayPlan.tsx`, `src/ui/LogSheet.tsx`).
- **Koledar**, **Kettlebell**, **Napredek** (grafi in slike), **Izziv** (cilj, lestvica, kamera brez povezave, namestitev, kopija).
- `src/ui/net.ts`: povezava, prenos kamere vnaprej, namestitev, tresljaj. `src/main.tsx` sam prikaže novo različico.
- `src/ui/Logo.tsx`: logotip; uvod enkrat na dan, pest ob opravljenem dnevu (`DayWon.tsx`), Perunov pogled ob začetku (`Begun.tsx`) in na koncu izziva. Datoteke so v `public/art/` (znak, napis, zagon, pogled).
- Pri samodejnem štetju se različica izbere pred začetkom, vidna je med štetjem, po seriji pa jo je mogoče popraviti za vsako serijo posebej.
- Barve: Deep Cocoa `#2B1710` (podlaga), Bright Turquoise `#19D3C5` (sklece, glavni gumbi), Warm Sand `#EADBC8` (počepi, besedilo). Spremenljivke so na vrhu `src/styles.css`.
- `src/remind/`: obvestila. `slots.ts` izračuna čase in besedila, `push.ts` jih naroči pri ntfy.sh (samo časi in naslov za dostavo), service worker pokaže besedilo iz naprave. `src/ui/screen.ts` obide napako iOS s prenizkim oknom nameščene aplikacije.
