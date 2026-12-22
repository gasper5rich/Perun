# PERUN – Kronike moči

React, TypeScript, Vite, IndexedDB, PWA. Deluje brez strežnika in brez povezave.

    npm install
    npm run dev      # razvoj
    npm test         # testi pogojev, zaščit, shrambe in vsebine
    npm run build    # dist/, vključno s service workerjem

## Kje je kaj

- `src/data/achievements.ts`: vsi pogoji, cilji, redkosti in pravila 90-dnevnega programa
- `src/data/entities/`: vsebina Codexa, `src/data/sources.ts`: register virov
- `src/domain/engine.ts`: Achievement Engine, `src/domain/stats.ts`: izračun napredka
- `src/storage/db.ts`: IndexedDB in migracije, `src/storage/transfer.ts`: varnostna kopija in uvoz (Garmin)
- `public/codex/`: logotipi (SVG), ilustracije in miniature (WebP)
- `orodja/`: izvorna koda grafik (C in Python); poti v `final.sh` in `logos.py` prilagodi svojemu računalniku

## Samodejno štetje

- `src/counting/methods.ts`: seznam načinov in navodila, `signals.ts`: iz slike ali senzorja v globino gibanja, `repCounter.ts`: iz globine v ponovitve
- `public/vision/`: MediaPipe (Google, Apache 2.0), modela za obraz in telo. Slika ostane v napravi; pravilo CSP v zgrajeni strani prepreči pošiljanje statistike knjižnice.
- Kamera in senzorji delujejo samo prek HTTPS ali na localhost.

## Nova entiteta

1. Dodaj zapis v ustrezno datoteko v `src/data/entities/`.
2. Dodaj `<id>-logo.svg`, `<id>-illustration.webp` in `<id>-thumbnail.webp` v `public/codex/<zbirka>/`.
3. Dodaj vrstico v `src/data/achievements.ts` z istim `entityId`.

Test preveri, da so vse tri slike unikatne in da viri obstajajo. Pri tem prilagodi pričakovano število entitet (18).

## Na iPhone

`dist/` objavi na naslovu HTTPS (priložen je potek za GitHub Pages), odpri v Safariju in izberi Deli, Dodaj na začetni zaslon.
