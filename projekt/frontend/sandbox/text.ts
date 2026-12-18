import type { DispatchEventType, DriverTraitCode, IncidentSeverity, ScenarioType, Sentiment } from "../src/types/diskrak";

export const FIRST_NAMES = [
  "Marek",
  "Krzysztof",
  "Piotr",
  "Anna",
  "Katarzyna",
  "Tomasz",
  "Jan",
  "Michał",
  "Agnieszka",
  "Paweł",
  "Magdalena",
  "Grzegorz",
  "Ewa",
  "Łukasz",
  "Joanna",
  "Wojciech",
  "Barbara",
  "Kamil",
  "Zofia",
  "Andrzej",
];

export const LAST_NAMES = [
  "Nowak",
  "Wójcik",
  "Kowalczyk",
  "Mazur",
  "Krawczyk",
  "Zając",
  "Król",
  "Wieczorek",
  "Wróbel",
  "Stępień",
  "Pawlak",
  "Dudek",
  "Kozieł",
  "Sowa",
  "Gajewski",
  "Bielecki",
  "Piątek",
  "Kmita",
  "Rogala",
  "Zięba",
];

export interface TraitDefinition {
  code: DriverTraitCode;
  name: string;
  description: string;
  energyMultiplier: number;
  speedMultiplier: number;
  stressMultiplier: number;
  allowsOvertime: boolean;
}

export const TRAITS: TraitDefinition[] = [
  {
    code: "ECO_DRIVER",
    name: "Mistrz Eko-Jazdy",
    description: "Płynnie rusza i hamuje silnikiem — zużywa o 15% mniej energii.",
    energyMultiplier: 0.85,
    speedMultiplier: 1.0,
    stressMultiplier: 1.0,
    allowsOvertime: true,
  },
  {
    code: "SPEEDSTER",
    name: "Rajdowiec z Alej",
    description: "Nadrabia opóźnienia (+18% prędkości), ale pali więcej i szybciej się stresuje.",
    energyMultiplier: 1.2,
    speedMultiplier: 1.18,
    stressMultiplier: 1.15,
    allowsOvertime: true,
  },
  {
    code: "CALM_VETERAN",
    name: "Oaza Spokoju",
    description: "Stres rośnie o 50% wolniej — korki na Alejach nie robią na nim wrażenia.",
    energyMultiplier: 1.0,
    speedMultiplier: 1.0,
    stressMultiplier: 0.5,
    allowsOvertime: true,
  },
  {
    code: "STRICT_UNIONIST",
    name: "Twardy Związkowiec",
    description: "Zna regulamin na pamięć. Odmawia jazdy równo po 8 godzinach zmiany.",
    energyMultiplier: 1.0,
    speedMultiplier: 1.0,
    stressMultiplier: 0.9,
    allowsOvertime: false,
  },
];

export interface ScenarioDefinition {
  type: ScenarioType;
  title: string;
  subtitle: string;
  description: string;
  severity: IncidentSeverity;
  durationTicks: number;
  effectsSummary: string[];
}

export const SCENARIOS: ScenarioDefinition[] = [
  {
    type: "DLUGA_TRAM_BLOCKAGE",
    title: "Klątwa ulicy Długiej",
    subtitle: "Blokada torowiska",
    description: "Dostawczak zaparkował na torach ul. Długiej, między Starym a Nowym Kleparzem.",
    severity: "HIGH",
    durationTicks: 360,
    effectsSummary: ["Blokada torowiska Stary Kleparz – Nowy Kleparz", "Korki ×2,2 na ul. Długiej"],
  },
  {
    type: "BASZTOWA_RAIL_BUCKLING",
    title: "Wybrzuszenie szyny na Basztowej",
    subtitle: "Awaria torów (34°C)",
    description: "Upał wybrzuszył szynę między Starym Kleparzem a Teatrem Słowackiego. Na Bagateli rośnie tłum.",
    severity: "CRITICAL",
    durationTicks: 420,
    effectsSummary: ["Blokada torowiska na ul. Basztowej", "+350 pasażerów na Bagateli"],
  },
  {
    type: "MOGILSKIE_POWER_FAILURE",
    title: "Awaria podstacji Rondo Mogilskie",
    subtitle: "Brak zasilania trakcji",
    description: "Wyłącznik szybki podstacji odciął zasilanie wokół Ronda Mogilskiego i Grzegórzeckiego.",
    severity: "CRITICAL",
    durationTicks: 300,
    effectsSummary: ["Brak prądu w sieci trakcyjnej", "Przejadą tylko Lajkoniki z baterią"],
  },
  {
    type: "TAURON_ARENA_CONCERT",
    title: "Koncert w TAURON Arenie",
    subtitle: "Tłum pasażerów",
    description: "Koniec koncertu — 1800 osób rusza na przystanek TAURON Arena Kraków Wieczysta.",
    severity: "MEDIUM",
    durationTicks: 300,
    effectsSummary: ["+1800 pasażerów na Wieczystej", "Korki ×2,8 wokół Areny"],
  },
  {
    type: "ALEJE_BUS_BUNCHING",
    title: "Paraliż na Alejach",
    subtitle: "Stadne kursowanie",
    description: "Kolizja na Alejach Trzech Wieszczów — autobusy zbijają się w stada między AGH a Nowym Kleparzem.",
    severity: "HIGH",
    durationTicks: 300,
    effectsSummary: ["Korki ×3,9 na Alejach", "Ryzyko stadnego kursowania"],
  },
];

export const SCENARIO_ALIASES: Record<string, ScenarioType> = {
  dluga: "DLUGA_TRAM_BLOCKAGE",
  długa: "DLUGA_TRAM_BLOCKAGE",
  basztowa: "BASZTOWA_RAIL_BUCKLING",
  mogilskie: "MOGILSKIE_POWER_FAILURE",
  tauron: "TAURON_ARENA_CONCERT",
  aleje: "ALEJE_BUS_BUNCHING",
};

const HANDLES_BY_SENTIMENT: Record<Sentiment, string[]> = {
  POSITIVE: ["@Student_AGH", "@Mieszkanka_Huty", "@kurdwanowianka", "@rowerem_po_krakowie", "@nowohucianin", "@lajkonik_fan"],
  NEUTRAL: ["@krakus_z_kazimierza", "@pasazer_52", "@zakochany_w_MPK", "@obserwator_rond", "@dziadek_z_podgorza"],
  ANGRY: ["@Krakowski_Alarm", "@mieszkaniec_18", "@wkurzony_z_bronowic", "@spozniony_na_lab", "@stoje_na_mrozie", "@pasazer_z_czyzyn"],
};

export function pickHandle(sentiment: Sentiment, random: () => number): string {
  const list = HANDLES_BY_SENTIMENT[sentiment];
  return list[Math.floor(random() * list.length)];
}

export function shortDistrictName(name: string): string {
  return name.replace(/^[IVXLC]+\s+/, "");
}

const TEMPLATES: Record<DispatchEventType, { positive: string[]; negative: string[] }> = {
  DELAY_OCCURRED: {
    positive: ["Wreszcie jedzie zgodnie z rozkładem w dzielnicy {d}. Brawo dyspozytornia!"],
    negative: [
      "Znowu czekam 25 minut na przystanku w dzielnicy {d}. Kto tym zarządza?!",
      "{d}: tramwaj stoi od kwadransa, a w aplikacji „za 2 minuty”. Jak zawsze.",
      "Spóźnię się na laboratorium przez korek w dzielnicy {d}. Dzięki, MPK.",
    ],
  },
  ECO_VEHICLE_DEPLOYED: {
    positive: [
      "Nowy elektryk na trasie w dzielnicy {d}! Cicho i bez spalin — szacun.",
      "Lajkonik pod blokiem w dzielnicy {d}. Klimatyzacja działa, można żyć!",
    ],
    negative: ["Ładne te nowe wozy, tylko czemu nie w dzielnicy {d}?"],
  },
  DIESEL_IN_CENTER: {
    positive: ["Dobrze, że stary Jelcz zjechał z centrum. {d} oddycha."],
    negative: [
      "Serio puściliście kopcącego diesla przez {d}?! Nie da się oddychać!",
      "Jelcz w dzielnicy {d} w 2026 roku. Smog sam się nie zrobi…",
    ],
  },
  TEMP_LINE_LAUNCHED: {
    positive: [
      "Szacun dla dyspozytora! Linia zastępcza podstawiona błyskawicznie w dzielnicy {d}!",
      "Dzięki za rezerwowy autobus w dzielnicy {d}! Zdążyłem na zajęcia.",
    ],
    negative: ["Autobus zastępczy w dzielnicy {d} zapchany jak puszka sardynek."],
  },
  STOP_BUILT: {
    positive: [
      "Nowy przystanek w dzielnicy {d}! Wreszcie nie trzeba drałować pół kilometra.",
      "{d} ma nowy przystanek. Tak się dba o mieszkańców!",
    ],
    negative: ["Kolejny przystanek w dzielnicy {d}, a tramwaj i tak jedzie wolniej…"],
  },
  OVERCROWDING: {
    positive: ["Luźno w tramwaju w dzielnicy {d}. Ktoś tu dobrze ustawił takt."],
    negative: [
      "Tłok na przystanku w dzielnicy {d} jak na Wiankach. Dorzućcie wozów!",
      "Nie zmieściłem się do trzeciego tramwaju z rzędu. {d}, godzina szczytu.",
    ],
  },
};

const AMBIENT = [
  "Takt na 52 jest dziś super, jak w zegarku.",
  "Motorniczy z 50-tki zaczekał na mnie na Rondzie Grzegórzeckim. Złoty człowiek!",
  "Czy ktoś widział dzisiaj Lajkonika na 18? Pytam dla kolegi.",
  "Pierwszy raz od tygodnia siedzę w autobusie. Dziwne uczucie.",
  "Kanar na Krowodrzy Górce, uważajcie!",
  "Kto wymyślił, żeby 179 jeździło przez całe miasto? Kocham tę linię.",
];

export function eventComment(type: DispatchEventType, positive: boolean, district: string, random: () => number): string {
  const pool = positive ? TEMPLATES[type].positive : TEMPLATES[type].negative;
  const template = pool[Math.floor(random() * pool.length)];
  return template.replaceAll("{d}", shortDistrictName(district));
}

export function ambientComment(random: () => number): string {
  return AMBIENT[Math.floor(random() * AMBIENT.length)];
}

export const RANK_LABELS: Record<string, string> = {
  TRAINEE: "Stażysta",
  JUNIOR_DISPATCHER: "Młodszy dyspozytor",
  SHIFT_COMMANDER: "Kierownik zmiany",
  CHIEF_TRAFFIC_ENGINEER: "Główny inżynier ruchu",
  MPK_PRESIDENT: "Prezes MPK",
};
