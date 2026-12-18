import type { LeftPanelTab, ModalKey, ScenarioType, SimulationSpeed } from "../src/types/diskrak";
import { RANK_LABELS, SCENARIOS, SCENARIO_ALIASES } from "./text";
import { ApiError, type World } from "./world";

export interface CommandResult {
  ok: boolean;
  output: string;
}

export interface CommandSpec {
  name: string;
  aliases: string[];
  usage: string;
  description: string;
}

export const COMMANDS: CommandSpec[] = [
  { name: "pomoc", aliases: ["help", "?"], usage: "pomoc", description: "Lista komend" },
  { name: "status", aliases: ["st"], usage: "status", description: "Zegar, budżet, ocena, zdarzenia i karty asystenta" },
  { name: "predkosc", aliases: ["speed", "prędkość"], usage: "predkosc <pauza|1|5|15>", description: "Prędkość symulacji" },
  { name: "czas", aliases: ["time"], usage: "czas <HH:MM>", description: "Przestaw zegar symulacji" },
  { name: "scenariusz", aliases: ["scenario", "sc"], usage: "scenariusz <dluga|basztowa|mogilskie|tauron|aleje|lista>", description: "Wywołaj krakowski scenariusz" },
  { name: "zakoncz", aliases: ["resolve"], usage: "zakoncz <wszystkie|id>", description: "Zakończ zdarzenie" },
  { name: "awaria", aliases: ["breakdown"], usage: "awaria [nr boczny]", description: "Awaria losowego lub wskazanego pojazdu" },
  { name: "rekomendacje", aliases: ["recs", "karty"], usage: "rekomendacje", description: "Oczekujące karty asystenta" },
  { name: "zatwierdz", aliases: ["approve", "ok"], usage: "zatwierdz [nr|id|podmiana|objazd|zastepcza|takt]", description: "Zatwierdź kartę (domyślnie najpewniejszą)" },
  { name: "odrzuc", aliases: ["reject"], usage: "odrzuc [nr|id]", description: "Odrzuć kartę" },
  { name: "cofnij", aliases: ["undo"], usage: "cofnij [id]", description: "Cofnij ostatnią zatwierdzoną decyzję" },
  { name: "zmeczenie", aliases: ["tire", "zmęczenie"], usage: "zmeczenie [kod MPK]", description: "Zmęcz kierowcę — asystent zaproponuje podmianę" },
  { name: "budzet", aliases: ["budget", "budżet"], usage: "budzet <ustaw|dodaj> <kwota> [tytuł]", description: "Zmień stan konta" },
  { name: "ocena", aliases: ["score"], usage: "ocena <0-100>", description: "Ustaw zadowolenie wszystkich dzielnic" },
  { name: "dzielnica", aliases: ["district"], usage: "dzielnica <nazwa> <0-100>", description: "Ustaw zadowolenie dzielnicy" },
  { name: "spotted", aliases: ["wpis"], usage: "spotted \"<treść>\" [dzielnica] [punkty]", description: "Dodaj wpis do Spotted MPK" },
  { name: "kup", aliases: ["buy"], usage: "kup <LAJKONIK|KRAKOWIAK|SOLARIS_E18|JELCZ_DIESEL>", description: "Kup pojazd" },
  { name: "rekrutuj", aliases: ["recruit"], usage: "rekrutuj", description: "Zatrudnij losowego kierowcę" },
  { name: "przystanek", aliases: ["stop"], usage: "przystanek \"<nazwa>\" [ladowarka]", description: "Zbuduj przystanek na trasie linii 50" },
  { name: "linia", aliases: ["line"], usage: "linia <numer> <przystanek>; <przystanek>; …", description: "Utwórz linię zastępczą po nazwach przystanków" },
  { name: "zapisz", aliases: ["save"], usage: "zapisz \"<nazwa>\"", description: "Zapisz grę" },
  { name: "wczytaj", aliases: ["load"], usage: "wczytaj <id>", description: "Wczytaj zapis" },
  { name: "zapisy", aliases: ["saves"], usage: "zapisy", description: "Lista zapisów" },
  { name: "reset", aliases: [], usage: "reset", description: "Nowa zmiana od 06:00" },
  { name: "ui", aliases: [], usage: "ui <zakladka|otworz|zamknij|trasa|kierowca|mapa|karta|toast> …", description: "Steruj interfejsem w przeglądarce" },
];

const SPEEDS: Record<string, SimulationSpeed> = {
  pauza: "PAUSED",
  pause: "PAUSED",
  "0": "PAUSED",
  "1": "NORMAL_1X",
  "1x": "NORMAL_1X",
  "5": "FAST_5X",
  "5x": "FAST_5X",
  "15": "ULTRA_15X",
  "15x": "ULTRA_15X",
};

const STRATEGY_KEYWORDS: Record<string, string> = {
  podmiana: "DRIVER_RELIEF",
  objazd: "DYNAMIC_REROUTE",
  zastepcza: "TEMPORARY_BUS_LINE",
  zastępcza: "TEMPORARY_BUS_LINE",
  takt: "ANTI_BUNCHING",
};

const TABS: Record<string, LeftPanelTab> = {
  asystent: "assistant",
  assistant: "assistant",
  siec: "network",
  sieć: "network",
  network: "network",
  kreator: "network",
  kadry: "drivers",
  kierowcy: "drivers",
  drivers: "drivers",
};

const MODALS: Record<string, ModalKey> = {
  sklep: "shop",
  shop: "shop",
  analityka: "analytics",
  slupki: "analytics",
  słupki: "analytics",
  analytics: "analytics",
  zapisy: "saves",
  zapis: "saves",
  saves: "saves",
};

export function tokenize(line: string): string[] {
  const tokens: string[] = [];
  const pattern = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) tokens.push(match[1] ?? match[2] ?? match[3]);
  return tokens;
}

function resolveCommand(name: string) {
  const lower = name.toLowerCase();
  return COMMANDS.find((c) => c.name === lower || c.aliases.includes(lower));
}

function dec(value: number) {
  return value.toFixed(1).replace(".", ",");
}

function pln(value: number) {
  return `${Math.round(value).toLocaleString("pl-PL")} zł`;
}

function pickPending(world: World, arg?: string) {
  const pending = world.recommendations().filter((r) => r.status === "PENDING");
  if (pending.length === 0) throw new ApiError(404, "Brak oczekujących kart asystenta.");
  if (!arg) return [...pending].sort((a, b) => b.confidenceScore - a.confidenceScore)[0];
  const strategy = STRATEGY_KEYWORDS[arg.toLowerCase()];
  if (strategy) {
    const match = pending.find((r) => r.strategy === strategy);
    if (!match) throw new ApiError(404, `Brak oczekującej karty typu „${arg}”.`);
    return match;
  }
  const index = Number(arg);
  if (Number.isInteger(index) && index >= 1 && index <= pending.length) return pending[index - 1];
  const found = pending.find((r) => r.id.startsWith(arg));
  if (!found) throw new ApiError(404, `Nie znaleziono karty „${arg}”.`);
  return found;
}

export function executeCommand(world: World, line: string): CommandResult {
  const tokens = tokenize(line.trim());
  if (tokens.length === 0) return { ok: true, output: "" };
  const spec = resolveCommand(tokens[0]);
  if (!spec) return { ok: false, output: `Nieznana komenda „${tokens[0]}”. Wpisz: pomoc` };
  const args = tokens.slice(1);
  try {
    return { ok: true, output: run(world, spec.name, args, line) };
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, output: error.message };
    return { ok: false, output: error instanceof Error ? error.message : String(error) };
  }
}

function run(world: World, name: string, args: string[], rawLine: string): string {
  switch (name) {
    case "pomoc":
      return COMMANDS.map((c) => `${c.usage.padEnd(52)} ${c.description}`).join("\n");
    case "status": {
      const s = world.status();
      const lines = [
        `Zegar ${s.clock} · ${s.speed} · budżet ${pln(s.budget.balancePln)} (${s.budget.hourlyBalancePln >= 0 ? "+" : ""}${pln(s.budget.hourlyBalancePln)}/h)`,
        `Ocena ${dec(s.rating.overallScore)} · ${s.rating.rankLabel} · XP ${s.rating.experiencePoints} · zadowolenie miasta ${dec(s.rating.citySatisfaction)}%`,
        `Pojazdy ${s.totals.vehiclesInService}/${s.totals.vehiclesTotal} w ruchu · kierowcy ${s.totals.driversOnDuty}/${s.totals.driversTotal} · pasażerowie ${s.totals.passengersOnBoard} w pojazdach, ${s.totals.waitingPassengers} czeka`,
        s.incidents.length > 0
          ? `Zdarzenia: ${s.incidents.map((i) => `${i.title} [${i.severity}] ${i.id.slice(0, 8)}`).join(" | ")}`
          : "Zdarzenia: brak",
        s.pendingRecommendations.length > 0
          ? `Karty asystenta:\n${s.pendingRecommendations.map((r, i) => `  ${i + 1}. ${r.title} · pewność ${Math.round(r.confidence * 100)}% · ${pln(r.cost)} · ${r.id.slice(0, 8)}`).join("\n")}`
          : "Karty asystenta: brak oczekujących",
        `Zapisy gry: ${s.saves}`,
      ];
      return lines.join("\n");
    }
    case "predkosc": {
      const speed = SPEEDS[(args[0] ?? "").toLowerCase()];
      if (!speed) throw new ApiError(400, "Użycie: predkosc <pauza|1|5|15>");
      world.setSpeed(speed);
      return `Prędkość symulacji: ${speed}`;
    }
    case "czas":
      return `Zegar przestawiony na ${world.sandboxSetClock(args[0] ?? "")}`;
    case "scenariusz": {
      const key = (args[0] ?? "lista").toLowerCase();
      if (key === "lista" || key === "list") {
        return SCENARIOS.map(
          (s) => `${Object.entries(SCENARIO_ALIASES).find(([, v]) => v === s.type)?.[0]?.padEnd(10)} ${s.title} [${s.severity}] — ${s.subtitle}`,
        ).join("\n");
      }
      const type: ScenarioType | undefined = SCENARIO_ALIASES[key] ?? (SCENARIOS.find((s) => s.type === key.toUpperCase())?.type);
      if (!type) throw new ApiError(400, "Nieznany scenariusz. Wpisz: scenariusz lista");
      const incident = world.triggerScenario(type);
      return `Wywołano: ${incident.title} [${incident.severity}] · ${incident.effects.map((e) => e.description).join("; ")}\nAsystent przygotuje karty za ~2 s.`;
    }
    case "zakoncz": {
      const target = (args[0] ?? "wszystkie").toLowerCase();
      const active = world.telemetry().activeIncidents;
      if (active.length === 0) return "Brak aktywnych zdarzeń.";
      const chosen = target === "wszystkie" || target === "all" ? active : active.filter((i) => i.id.startsWith(target));
      if (chosen.length === 0) throw new ApiError(404, `Brak zdarzenia o id „${target}”.`);
      for (const incident of chosen) world.resolveIncident(incident.id);
      return `Zakończono: ${chosen.map((i) => i.title).join(", ")}`;
    }
    case "awaria": {
      const incident = world.sandboxBreakVehicle(args[0]);
      return `${incident.title} — ${incident.description}`;
    }
    case "rekomendacje": {
      const pending = world.recommendations().filter((r) => r.status === "PENDING");
      if (pending.length === 0) return "Brak oczekujących kart.";
      return pending
        .map(
          (r, i) =>
            `${i + 1}. ${r.title}\n   ${r.aiJustification}\n   pewność ${Math.round(r.confidenceScore * 100)}% · koszt ${pln(r.totalCost)} · ${r.predictedDistrictImpact || "brak wpływu"} · id ${r.id.slice(0, 8)}`,
        )
        .join("\n");
    }
    case "zatwierdz": {
      const recommendation = pickPending(world, args[0]);
      const result = world.approve(recommendation.id);
      return `Zatwierdzono: ${result.title} (koszt ${pln(result.totalCost)})`;
    }
    case "odrzuc": {
      const recommendation = pickPending(world, args[0]);
      world.reject(recommendation.id);
      return `Odrzucono: ${recommendation.title}`;
    }
    case "cofnij": {
      const approved = world.recommendations().filter((r) => r.status === "APPROVED");
      if (approved.length === 0) throw new ApiError(404, "Brak decyzji do cofnięcia.");
      const target = args[0] ? approved.find((r) => r.id.startsWith(args[0])) : approved[0];
      if (!target) throw new ApiError(404, `Nie znaleziono decyzji „${args[0]}”.`);
      world.undo(target.id);
      return `Cofnięto: ${target.title}`;
    }
    case "zmeczenie": {
      const driver = world.sandboxTireDriver(args[0]);
      return `${driver.firstName} ${driver.lastName} (${driver.employeeCode}) ma teraz ${Math.round(driver.continuous)} min jazdy ciągłej. Asystent wystawi kartę podmiany.`;
    }
    case "budzet": {
      const mode = (args[0] ?? "").toLowerCase();
      const amount = Number((args[1] ?? "").replace(/[\s_]/g, "").replace(",", "."));
      if (!Number.isFinite(amount) || !["ustaw", "set", "dodaj", "add"].includes(mode)) {
        throw new ApiError(400, "Użycie: budzet <ustaw|dodaj> <kwota> [tytuł]");
      }
      const balance = world.sandboxSetBudget(amount, mode === "ustaw" || mode === "set" ? "set" : "add", args.slice(2).join(" ") || undefined);
      return `Stan konta: ${pln(balance)}`;
    }
    case "ocena": {
      const value = Number(args[0]);
      if (!Number.isFinite(value)) throw new ApiError(400, "Użycie: ocena <0-100>");
      const score = world.sandboxSetScore(value);
      const rank = world.telemetry().rating.rank;
      return `Ocena ${dec(score)} · ranga: ${RANK_LABELS[rank]}`;
    }
    case "dzielnica": {
      const value = Number(args[args.length - 1]);
      const query = args.slice(0, -1).join(" ");
      if (!query || !Number.isFinite(value)) throw new ApiError(400, "Użycie: dzielnica <nazwa> <0-100>");
      return `${world.sandboxSetDistrict(query, value)}: ${value}%`;
    }
    case "spotted": {
      if (!args[0]) throw new ApiError(400, "Użycie: spotted \"<treść>\" [dzielnica] [punkty]");
      const points = args[2] !== undefined ? Number(args[2]) : args[1] !== undefined && Number.isFinite(Number(args[1])) ? Number(args[1]) : undefined;
      const district = args[1] !== undefined && !Number.isFinite(Number(args[1])) ? args[1] : undefined;
      const comment = world.sandboxComment(args[0], district, points);
      return `${comment.authorHandle} (${comment.districtName}): ${comment.message}`;
    }
    case "kup": {
      const code = (args[0] ?? "").toUpperCase();
      const model = world.vehicleModels().find((m) => m.code === code);
      if (!model) throw new ApiError(400, "Użycie: kup <LAJKONIK|KRAKOWIAK|SOLARIS_E18|JELCZ_DIESEL>");
      const depots = world.depots();
      const query = args.slice(1).join(" ").toLowerCase();
      const depot =
        (query && depots.find((d) => d.name.toLowerCase().includes(query))) ||
        (model.category === "TRAM" ? depots.find((d) => d.name.includes("Podgórze")) : depots.find((d) => d.name.includes("Wola"))) ||
        depots[0];
      const vehicle = world.purchase({ modelCode: code, depotId: depot.id });
      return `Kupiono ${vehicle.modelName} ${vehicle.sideNumber} (${depot.name})${vehicle.lineNumber ? ` — jedzie na linię ${vehicle.lineNumber}` : ""}`;
    }
    case "rekrutuj": {
      const driver = world.recruit();
      return `Zatrudniono ${driver.firstName} ${driver.lastName} (${driver.employeeCode}) — ${driver.traitName}, ${driver.hourlyWagePln.toFixed(2)} zł/h`;
    }
    case "przystanek": {
      const stopName = args[0];
      if (!stopName) throw new ApiError(400, "Użycie: przystanek \"<nazwa>\" [ladowarka]");
      const target = world.segmentForStopBuild();
      if (!target) throw new ApiError(404, "Nie znaleziono odcinka do budowy.");
      const charger = args.slice(1).some((a) => a.toLowerCase().startsWith("lad") || a.toLowerCase().startsWith("ład"));
      const stop = world.buildStop({ name: stopName, segmentId: target.segmentId, coordinates: target.coordinates, terminalLoop: false, pantographCharger: charger });
      return `Zbudowano przystanek „${stop.name}” (${stop.coordinates.lat.toFixed(5)}, ${stop.coordinates.lng.toFixed(5)}) za ${pln(stop.constructionCost)}`;
    }
    case "linia": {
      const lineNumber = args[0];
      const rest = rawLine.trim().split(/\s+/).slice(2).join(" ");
      const names = rest.split(";").map((n) => n.trim()).filter(Boolean);
      if (!lineNumber || names.length < 2) throw new ApiError(400, "Użycie: linia <numer> <przystanek>; <przystanek>; …");
      const stopIds = names.map((n) => {
        const stop = world.findStopByName(n);
        if (!stop) throw new ApiError(404, `Nie znaleziono przystanku „${n}”.`);
        return stop.id;
      });
      const preview = world.createRoute({ lineNumber, routeType: "TEMPORARY_REPLACEMENT", stopIds, frequencyMinutes: 8 });
      return `Linia ${preview.lineNumber}: ${preview.totalDistanceKm} km, ~${Math.round(preview.estimatedTravelMinutes)} min`;
    }
    case "zapisz": {
      const slot = world.save(args.join(" ") || `Zapis ${world.telemetry().simulatedClock.slice(0, 5)}`);
      return `Zapisano #${slot.id} „${slot.saveName}” (${slot.inGameClock})`;
    }
    case "wczytaj": {
      const id = Number(args[0] ?? world.listSaves()[0]?.id);
      const slot = world.load(id);
      return `Wczytano #${slot.id} „${slot.saveName}”`;
    }
    case "zapisy": {
      const saves = world.listSaves();
      if (saves.length === 0) return "Brak zapisów.";
      return saves.map((s) => `#${s.id} ${s.saveName} · ${s.inGameClock} · ${pln(s.budgetPln)} · ocena ${s.dispatcherScore}`).join("\n");
    }
    case "reset":
      world.reset(Math.floor(Math.random() * 100000));
      return "Nowa zmiana: 06:00, budżet 2 500 000 zł.";
    case "ui":
      return runUi(world, args);
    default:
      throw new ApiError(400, `Komenda ${name} nie jest obsługiwana.`);
  }
}

function runUi(world: World, args: string[]): string {
  const action = (args[0] ?? "").toLowerCase();
  switch (action) {
    case "zakladka":
    case "zakładka":
    case "tab": {
      const tab = TABS[(args[1] ?? "").toLowerCase()];
      if (!tab) throw new ApiError(400, "Użycie: ui zakladka <asystent|siec|kadry>");
      world.publishUi({ action: "tab", tab });
      return `UI: zakładka ${args[1]}`;
    }
    case "otworz":
    case "otwórz":
    case "open": {
      const modal = MODALS[(args[1] ?? "").toLowerCase()];
      if (!modal) throw new ApiError(400, "Użycie: ui otworz <sklep|analityka|zapisy>");
      world.publishUi({ action: "open", modal });
      return `UI: otwarto ${args[1]}`;
    }
    case "zamknij":
    case "close":
      world.publishUi({ action: "close" });
      return "UI: zamknięto okna";
    case "trasa":
    case "route": {
      const route = world.findRouteByLine(args[1] ?? "50");
      if (!route) throw new ApiError(404, `Nie znaleziono linii ${args[1]}.`);
      world.publishUi({ action: "tab", tab: "network" });
      world.publishUi({ action: "previewRoute", routeId: route.id });
      return `UI: podgląd linii ${route.lineNumber}`;
    }
    case "kierowca":
    case "driver": {
      const driver = args[1] ? world.findDriver(args.slice(1).join(" ")) : world.mostTiredDriver();
      if (!driver) throw new ApiError(404, "Nie znaleziono kierowcy.");
      world.publishUi({ action: "tab", tab: "drivers" });
      world.publishUi({ action: "openDriver", driverId: driver.id });
      return `UI: karta kierowcy ${driver.firstName} ${driver.lastName}`;
    }
    case "mapa":
    case "map": {
      const stop = world.findStopByName(args.slice(1).join(" ") || "Rondo Mogilskie");
      if (!stop) throw new ApiError(404, "Nie znaleziono przystanku.");
      world.publishUi({ action: "flyTo", coordinates: { lat: stop.lat, lng: stop.lng }, zoom: 16 });
      return `UI: mapa → ${stop.name}`;
    }
    case "karta":
    case "card": {
      const pending = world.recommendations().filter((r) => r.status === "PENDING");
      const best = [...pending].sort((a, b) => b.confidenceScore - a.confidenceScore)[0];
      const target = args[1] ? (pending[Number(args[1]) - 1] ?? best) : best;
      world.publishUi({ action: "tab", tab: "assistant" });
      world.publishUi({ action: "highlightRecommendation", recommendationId: target?.id ?? null });
      return target ? `UI: podświetlono „${target.title}”` : "UI: brak kart do podświetlenia";
    }
    case "toast": {
      const message = args.slice(1).join(" ");
      if (!message) throw new ApiError(400, "Użycie: ui toast \"<tekst>\"");
      world.publishUi({ action: "toast", message, tone: "info" });
      return "UI: wysłano powiadomienie";
    }
    default:
      throw new ApiError(400, "Użycie: ui <zakladka|otworz|zamknij|trasa|kierowca|mapa|karta|toast> …");
  }
}
