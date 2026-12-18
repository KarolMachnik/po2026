# DisKrak — pulpit dyspozytora (Epic 10)

Interfejs webowy dyspozytorni MPK Kraków: Next.js 16 (App Router, TypeScript), HeroUI v3, Leaflet, Recharts
i STOMP over WebSocket. Działa z prawdziwym backendem Spring Boot albo z dołączoną **makietą** (`sandbox/`),
która symuluje epiki 3–9 na prawdziwej sieci Krakowa z seeda `V5__seed_krakow_mpk_data.sql`.

## Szybki start bez backendu (makieta + sterowanie z terminala)

```bash
cd frontend
npm install
npm run sandbox
```

Otwórz http://localhost:3000. `npm run sandbox` uruchamia jednocześnie makietę backendu (port 8090) i Next.js
(port 3000). W drugim terminalu:

```bash
npm run ster
```

To konsola sterowania symulacją (Tab podpowiada komendy, zdarzenia i wpisy Spotted spływają na żywo). Komenda
`demo` (albo `npm run demo`) odgrywa cały scenariusz testowy Epiku 10, a przeglądarka sama przełącza zakładki
i otwiera okna.

| Komenda | Co robi |
| --- | --- |
| `status` | zegar, budżet, ocena, zdarzenia, oczekujące karty asystenta |
| `predkosc pauza\|1\|5\|15` | prędkość symulacji |
| `czas 07:30` | przestawia zegar (np. na szczyt poranny) |
| `scenariusz dluga\|basztowa\|mogilskie\|tauron\|aleje` | wywołuje krakowski scenariusz z Epiku 6 |
| `zakoncz wszystkie` | kończy zdarzenia |
| `awaria [RG901]` | awaria losowego lub wskazanego pojazdu |
| `rekomendacje` · `zatwierdz [nr\|podmiana\|objazd\|takt]` · `odrzuc` · `cofnij` | karty asystenta |
| `zmeczenie [MPK-1042]` | zmęczony kierowca → asystent proponuje podmianę |
| `budzet dodaj 10000000 "Dotacja UE"` · `budzet ustaw 2500000` | stan konta |
| `ocena 90` · `dzielnica Nowa Huta 35` | zadowolenie miasta / dzielnicy, zmiana rangi |
| `spotted "Treść" [dzielnica] [punkty]` | własny wpis w feedzie |
| `kup LAJKONIK` · `rekrutuj` | sklep taborowy i kadry |
| `przystanek "Nazwa" [ladowarka]` · `linia 777 Rondo Mogilskie; Teatr Słowackiego` | kreator sieci |
| `zapisz "Nazwa"` · `zapisy` · `wczytaj [id]` · `reset` | zapis gry |
| `ui zakladka asystent\|siec\|kadry` | przełącza lewy panel w przeglądarce |
| `ui otworz sklep\|analityka\|zapisy` · `ui zamknij` | otwiera i zamyka okna |
| `ui trasa 50` · `ui kierowca [kod]` · `ui mapa Rondo Mogilskie` · `ui karta` · `ui toast "…"` | steruje widokiem |

Pojedyncza komenda bez trybu interaktywnego: `npm run ster -- scenariusz tauron`.

## Z prawdziwym backendem

```bash
docker compose up -d
cd backend && ./mvnw spring-boot:run
cd frontend && npm run dev
```

Frontend przepisuje `/api/*` na `BACKEND_URL` (domyślnie `http://localhost:8080`) i łączy się ze STOMP pod
`NEXT_PUBLIC_WS_URL` (domyślnie `ws://<host>:8080/ws-diskrak`). Pełna lista endpointów, kanałów i DTO, których
oczekuje interfejs: [KONTRAKT-API.md](KONTRAKT-API.md).

| Zmienna | Domyślnie | Znaczenie |
| --- | --- | --- |
| `BACKEND_URL` | `http://localhost:8080` | adres REST backendu (po stronie serwera Next.js) |
| `NEXT_PUBLIC_WS_URL` | `ws://<host>:8080/ws-diskrak` | endpoint STOMP |
| `NEXT_PUBLIC_TILE_URL` | Stadia Alidade Smooth Dark | własne kafelki mapy (Stadia działa bez klucza na localhost; przy błędach mapa sama przełącza się na Esri Dark Gray) |
| `NEXT_PUBLIC_DISKRAK_SANDBOX` | — | `1` włącza zdalne sterowanie interfejsem z konsoli |

## Co jest w interfejsie

- **HUD** — budżet z bilansem godzinowym, ocena 0–100 z rangą i dotacją, zegar symulacji, prędkość
  (Pauza/1×/5×/15×), przyciski sklepu, słupków i zapisu, stan połączenia.
- **Lewy panel** — Asystent AI (karty z pewnością, komendami, kosztem i wpływem na dzielnice; zatwierdzanie,
  odrzucanie i cofanie z historii rozkazów), Kreator sieci (podgląd tras z czasami i wąskimi gardłami, budowa
  przystanku kliknięciem w odcinek, rysowanie linii zastępczej kliknięciami przystanków), Kadry (wyszukiwarka,
  filtry, Karta Informacyjna Kierowcy MPK z tachografem, przerwa, podmiana, zwolnienie).
- **Mapa** — sieć tramwajowa i drogowa, pojazdy na żywo, blokady i awarie zasilania, plan asystenta, inspektor
  pojazdu, warstwy, wyśrodkowanie.
- **Prawy panel** — nastroje dzielnic (wagi wrażliwości w podpowiedzi), Spotted: MPK Kraków na żywo, panel
  5 scenariuszy i aktywne zdarzenia.
- **Okna** — sklep taborowy z historią transakcji, 4 wykresy słupkowe Recharts, sloty zapisu z potwierdzeniem
  wczytania.

Skróty: `Spacja` pauza, `1/2/3` prędkość, `Q/W/E` zakładki, `T` sklep, `R` słupki, `Z` zapis, `Esc` anuluj.

## Struktura

```
frontend/
├── KONTRAKT-API.md        endpointy, kanały STOMP i DTO oczekiwane od backendu
├── sandbox/               makieta backendu (epiki 3–9) i konsola sterowania
│   ├── server.ts          REST + broker STOMP na porcie 8090
│   ├── world.ts           symulacja: ruch, tachografy, budżet, dzielnice, wypadki, asystent, zapisy
│   ├── seed.ts            parser seeda Krakowa z migracji Flyway V5
│   ├── commands.ts        interpreter komend konsoli
│   └── ctl.ts             konsola `npm run ster` i `demo`
└── src/
    ├── app/               layout (motyw, fonty) i strona
    ├── components/        hud/, sidebar-left/, sidebar-right/, map/, modals/, ui/
    ├── hooks/             połączenie live (STOMP + REST), skróty klawiszowe
    ├── lib/               klient REST (SWR), klient STOMP, formatowanie, etykiety
    ├── store/             stan live (telemetria) i stan interfejsu (zustand)
    └── types/diskrak.ts   interfejsy TypeScript odpowiadające DTO z Javy
```

Sprawdzenie typów: `npm run typecheck`. Build produkcyjny: `npm run build`.
