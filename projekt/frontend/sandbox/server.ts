import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { gzipSync } from "node:zlib";
import type { ScenarioType, SimulationSpeed } from "../src/types/diskrak";
import { COMMANDS, executeCommand } from "./commands";
import { StompBroker } from "./stomp";
import { ApiError, World } from "./world";

const PORT = Number(process.env.DISKRAK_SANDBOX_PORT ?? 8090);

type Handler = (context: { params: string[]; body: Record<string, unknown>; query: URLSearchParams }) => unknown;

interface Route {
  method: string;
  pattern: RegExp;
  handler: Handler;
}

let broker: StompBroker;
const world = new World((destination, payload) => broker?.publish(destination, payload));

const routes: Route[] = [];
const route = (method: string, path: string, handler: Handler) => {
  const pattern = new RegExp(`^${path.replace(/\{[^}]+\}/g, "([^/]+)")}$`);
  routes.push({ method, pattern, handler });
};

route("GET", "/api/network/topology", () => world.topology());
route("GET", "/api/network/routes", () => world.routeSummaries());
route("GET", "/api/network/routes/{id}/preview", ({ params }) => world.routePreview(params[0]));
route("POST", "/api/network/stops", ({ body }) => world.buildStop(body as never));
route("POST", "/api/network/routes", ({ body }) => world.createRoute(body as never));

route("GET", "/api/simulation/state", () => world.telemetry());
route("POST", "/api/simulation/speed", ({ body }) => world.setSpeed(body.speed as SimulationSpeed));

route("GET", "/api/fleet/models", () => world.vehicleModels());
route("GET", "/api/fleet/depots", () => world.depots());
route("POST", "/api/fleet/purchase", ({ body }) => world.purchase(body as never));
route("GET", "/api/budget/transactions", () => world.transactions());

route("GET", "/api/staff/drivers", () => world.drivers());
route("POST", "/api/staff/recruit", () => world.recruit());
route("POST", "/api/staff/drivers/{id}/break", ({ params }) => world.sendOnBreak(params[0]));
route("POST", "/api/staff/drivers/{id}/swap", ({ params }) => world.swapOnRoute(params[0]));
route("DELETE", "/api/staff/drivers/{id}", ({ params }) => world.dismiss(params[0]));

route("GET", "/api/incidents/scenarios", () => world.scenarios());
route("POST", "/api/incidents/scenarios/{type}", ({ params }) => world.triggerScenario(params[0] as ScenarioType));
route("POST", "/api/incidents/{id}/resolve", ({ params }) => world.resolveIncident(params[0]));

route("GET", "/api/assistant/recommendations", () => world.recommendations());
route("POST", "/api/assistant/recommendations/{id}/approve", ({ params }) => world.approve(params[0]));
route("POST", "/api/assistant/recommendations/{id}/reject", ({ params }) => world.reject(params[0]));
route("POST", "/api/assistant/recommendations/{id}/undo", ({ params }) => world.undo(params[0]));

route("GET", "/api/gamification/spotted", ({ query }) => world.spotted(Number(query.get("limit") ?? 50)));

route("GET", "/api/saves", () => world.listSaves());
route("POST", "/api/saves", ({ body }) => world.save(String(body.saveName ?? "")));
route("POST", "/api/saves/{id}/load", ({ params }) => world.load(Number(params[0])));
route("DELETE", "/api/saves/{id}", ({ params }) => world.deleteSave(Number(params[0])));

route("GET", "/api/analytics/bars", () => world.analytics());

route("GET", "/sandbox/status", () => ({ ...world.status(), clients: broker.clientCount }));
route("GET", "/sandbox/commands", () => COMMANDS);
route("POST", "/sandbox/command", ({ body }) => executeCommand(world, String(body.line ?? "")));

function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        resolve({});
      }
    });
  });
}

function respond(request: IncomingMessage, response: ServerResponse, status: number, payload: unknown) {
  const json = Buffer.from(JSON.stringify(payload ?? null), "utf8");
  const gzip = json.length > 8_192 && /\bgzip\b/.test(String(request.headers["accept-encoding"] ?? ""));
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    ...(gzip ? { "Content-Encoding": "gzip" } : {}),
  });
  response.end(gzip ? gzipSync(json) : json);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (request.method === "OPTIONS") return respond(request, response, 204, null);
  const match = routes
    .filter((r) => r.method === request.method)
    .map((r) => ({ r, m: r.pattern.exec(url.pathname) }))
    .find((entry) => entry.m);
  if (!match) {
    return respond(request, response, 404, { status: 404, error: "Not Found", message: `Brak endpointu ${request.method} ${url.pathname}` });
  }
  const body = request.method === "POST" ? await readBody(request) : {};
  try {
    const result = match.r.handler({ params: match.m!.slice(1).map(decodeURIComponent), body, query: url.searchParams });
    respond(request, response, 200, result);
  } catch (error) {
    if (error instanceof ApiError) {
      respond(request, response, error.status, { status: error.status, error: "Request failed", message: error.message });
    } else {
      console.error(error);
      respond(request, response, 500, { status: 500, error: "Internal Server Error", message: "Błąd symulatora — sprawdź terminal." });
    }
  }
});

broker = new StompBroker(server, "/ws-diskrak", (destination) => (destination === "/topic/telemetry" ? world.telemetry() : undefined));

server.listen(PORT, () => {
  world.start();
  console.log(`\n  DisKrak Sandbox — makieta backendu (epiki 3–9)`);
  console.log(`  REST      http://localhost:${PORT}/api/...`);
  console.log(`  STOMP     ws://localhost:${PORT}/ws-diskrak  (/topic/telemetry, /topic/spotted, /topic/recommendations, /topic/events)`);
  console.log(`  Sterowanie: npm run ster   (w drugim terminalu)\n`);
});

const shutdown = () => {
  world.stop();
  server.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
