import { createInterface, type Interface } from "node:readline";
import WebSocket from "ws";
import type { CitizenCommentDTO, DispatchFeedEventDTO } from "../src/types/diskrak";

const BASE = process.env.DISKRAK_SANDBOX_URL ?? "http://localhost:8090";
const WS_URL = BASE.replace(/^http/, "ws") + "/ws-diskrak";

const color = {
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  violet: (s: string) => `\x1b[35m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  amber: (s: string) => `\x1b[33m${s}\x1b[0m`,
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
};

const COMPLETIONS = [
  "pomoc",
  "status",
  "predkosc pauza",
  "predkosc 1",
  "predkosc 5",
  "predkosc 15",
  "czas 07:30",
  "scenariusz lista",
  "scenariusz dluga",
  "scenariusz basztowa",
  "scenariusz mogilskie",
  "scenariusz tauron",
  "scenariusz aleje",
  "zakoncz wszystkie",
  "awaria",
  "rekomendacje",
  "zatwierdz",
  "zatwierdz podmiana",
  "zatwierdz objazd",
  "zatwierdz takt",
  "odrzuc",
  "cofnij",
  "zmeczenie",
  "budzet dodaj 10000000",
  "budzet ustaw 2500000",
  "ocena 90",
  "dzielnica Nowa Huta 40",
  "spotted \"",
  "kup LAJKONIK",
  "kup KRAKOWIAK",
  "kup SOLARIS_E18",
  "kup JELCZ_DIESEL",
  "rekrutuj",
  "przystanek \"",
  "linia 777 Rondo Mogilskie; Teatr Słowackiego",
  "zapisz \"",
  "wczytaj",
  "zapisy",
  "reset",
  "ui zakladka asystent",
  "ui zakladka siec",
  "ui zakladka kadry",
  "ui otworz sklep",
  "ui otworz analityka",
  "ui otworz zapisy",
  "ui zamknij",
  "ui trasa 50",
  "ui kierowca",
  "ui mapa Rondo Mogilskie",
  "ui karta",
  "ui toast \"",
  "demo",
  "obserwuj",
  "cisza",
  "wyjdz",
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function send(line: string): Promise<{ ok: boolean; output: string }> {
  const response = await fetch(`${BASE}/sandbox/command`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ line }),
  });
  return (await response.json()) as { ok: boolean; output: string };
}

let rl: Interface | null = null;
let watching = true;

function print(text: string) {
  if (rl) {
    process.stdout.write("\r\x1b[2K");
    console.log(text);
    rl.prompt(true);
  } else {
    console.log(text);
  }
}

function printResult(result: { ok: boolean; output: string }) {
  if (!result.output) return;
  print(result.ok ? result.output : color.red(`✗ ${result.output}`));
}

function toneColor(tone: DispatchFeedEventDTO["tone"]) {
  return tone === "danger" ? color.red : tone === "warning" ? color.amber : tone === "success" ? color.green : color.cyan;
}

function connectFeed() {
  const socket = new WebSocket(WS_URL, ["v12.stomp"]);
  socket.on("open", () => {
    socket.send("CONNECT\naccept-version:1.2\nheart-beat:0,0\n\n\0");
    socket.send("SUBSCRIBE\nid:events\ndestination:/topic/events\n\n\0");
    socket.send("SUBSCRIBE\nid:spotted\ndestination:/topic/spotted\n\n\0");
  });
  socket.on("message", (data) => {
    if (!watching) return;
    for (const frame of data.toString().split("\0")) {
      if (!frame.startsWith("MESSAGE")) continue;
      const body = frame.slice(frame.indexOf("\n\n") + 2);
      const destination = /destination:(\S+)/.exec(frame)?.[1];
      try {
        if (destination === "/topic/events") {
          const event = JSON.parse(body) as DispatchFeedEventDTO;
          print(`${color.dim(event.simulatedClock)} ${toneColor(event.tone)("●")} ${event.message}`);
        } else if (destination === "/topic/spotted") {
          const comment = JSON.parse(body) as CitizenCommentDTO;
          const points = comment.pointsDelta > 0 ? color.green(`+${comment.pointsDelta}`) : comment.pointsDelta < 0 ? color.red(String(comment.pointsDelta)) : color.dim("0");
          print(`${color.dim(comment.timestamp)} ${color.violet(comment.authorHandle)} ${color.dim(`(${comment.districtName})`)} ${comment.message} ${points}`);
        }
      } catch {
        return;
      }
    }
  });
  socket.on("close", () => setTimeout(connectFeed, 2000));
  socket.on("error", () => socket.close());
}

interface DemoStep {
  say: string;
  commands: string[];
  wait: number;
}

const DEMO: DemoStep[] = [
  { say: "Nowa zmiana: 06:00, budżet startowy, prędkość 1×", commands: ["reset", "predkosc 1", "ui zamknij", "ui zakladka asystent"], wait: 2500 },
  { say: "Klątwa ulicy Długiej — blokada torowiska", commands: ["scenariusz dluga", "ui mapa Pędzichów"], wait: 4500 },
  { say: "Asystent wystawia karty — podświetlam najpewniejszą", commands: ["ui karta"], wait: 4500 },
  { say: "Zatwierdzam plan: objazd + linia zastępcza 704", commands: ["zatwierdz"], wait: 5000 },
  { say: "Kreator sieci: podgląd linii 50", commands: ["ui trasa 50"], wait: 5000 },
  { say: "Budowa przystanku z ładowarką pantografową na trasie 50", commands: ["przystanek \"Kurdwanów Nowy\" ladowarka"], wait: 4000 },
  { say: "Dotacja z UE na tabor (+12 mln zł) i sklep taborowy", commands: ["budzet dodaj 12000000 \"Dotacja UE: tabor niskoemisyjny\"", "ui otworz sklep"], wait: 4000 },
  { say: "Zakup Lajkonika — wyjeżdża na linię", commands: ["kup LAJKONIK"], wait: 4000 },
  { say: "Kadry: najbardziej zmęczony kierowca i jego tachograf", commands: ["ui zamknij", "zmeczenie", "ui kierowca"], wait: 5500 },
  { say: "Asystent proponuje podmianę kierowcy — zatwierdzam", commands: ["ui zakladka asystent", "ui karta"], wait: 3500 },
  { say: "", commands: ["zatwierdz podmiana"], wait: 3000 },
  { say: "Przewijam czas: 15× przez kilka sekund", commands: ["predkosc 15"], wait: 7000 },
  { say: "Słupki i analityka zmiany", commands: ["predkosc 1", "ui otworz analityka"], wait: 6500 },
  { say: "Zapis gry w slocie", commands: ["ui zamknij", "zapisz \"Demo — poranny szczyt\"", "ui otworz zapisy"], wait: 4000 },
  { say: "Koncert w TAURON Arenie psuje sytuację…", commands: ["ui zamknij", "scenariusz tauron"], wait: 4500 },
  { say: "…więc wczytuję zapis sprzed koncertu", commands: ["wczytaj", "ui otworz zapisy"], wait: 4000 },
  { say: "Koniec demo. Steruj dalej sam — wpisz: pomoc", commands: ["ui zamknij", "ui toast \"Demo zakończone — steruj z terminala: npm run ster\""], wait: 500 },
];

async function runDemo() {
  print(color.bold("\n▶ Demo Epiku 10 — patrz na przeglądarkę (http://localhost:3000)\n"));
  let index = 0;
  for (const step of DEMO) {
    if (step.say) {
      index += 1;
      print(`${color.cyan(`[${String(index).padStart(2, "0")}]`)} ${color.bold(step.say)}`);
    }
    for (const command of step.commands) {
      const result = await send(command);
      if (!result.ok) print(color.red(`     ✗ ${command}: ${result.output}`));
      else if (!command.startsWith("ui ")) print(color.dim(`     ${result.output.split("\n")[0]}`));
    }
    await sleep(step.wait);
  }
  print(color.green("\n✓ Demo zakończone.\n"));
}

async function handle(line: string) {
  const trimmed = line.trim();
  if (!trimmed) return;
  if (["wyjdz", "wyjdź", "exit", "quit", "q"].includes(trimmed)) {
    process.exit(0);
  }
  if (trimmed === "demo") return runDemo();
  if (trimmed === "obserwuj") {
    watching = true;
    return print(color.green("Podgląd zdarzeń włączony."));
  }
  if (trimmed === "cisza") {
    watching = false;
    return print(color.dim("Podgląd zdarzeń wyłączony (obserwuj — włącz)."));
  }
  printResult(await send(trimmed));
}

async function main() {
  try {
    await fetch(`${BASE}/sandbox/status`);
  } catch {
    console.log(color.red(`\nNie mogę połączyć się z makietą backendu (${BASE}).`));
    console.log(`Uruchom ją najpierw w osobnym terminalu:  ${color.bold("npm run sandbox")}\n`);
    process.exit(1);
  }

  const oneShot = process.argv.slice(2).join(" ").trim();
  if (oneShot) {
    if (oneShot === "demo") {
      watching = false;
      await runDemo();
    } else {
      printResult(await send(oneShot));
    }
    process.exit(0);
  }

  console.log(color.bold("\n  DisKrak — konsola sterowania symulacją"));
  console.log(color.dim(`  ${BASE} · Tab podpowiada komendy · demo uruchamia pokaz Epiku 10 · wyjdz kończy\n`));
  printResult(await send("status"));
  console.log("");

  rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: color.cyan("diskrak› "),
    completer: (line: string) => {
      const hits = COMPLETIONS.filter((c) => c.startsWith(line));
      return [hits.length ? hits : COMPLETIONS.filter((c) => c.startsWith(line.split(" ")[0])), line];
    },
    historySize: 200,
  });
  connectFeed();
  rl.prompt();
  let busy = Promise.resolve();
  rl.on("line", (line) => {
    busy = busy.then(() => handle(line)).catch((error) => print(color.red(String(error)))).then(() => rl?.prompt());
  });
  rl.on("close", () => {
    void busy.then(() => process.exit(0));
  });
}

void main();
