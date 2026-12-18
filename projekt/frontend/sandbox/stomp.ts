import type { IncomingMessage, Server } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";

interface Frame {
  command: string;
  headers: Record<string, string>;
  body: string;
}

interface Client {
  socket: WebSocket;
  subscriptions: Map<string, string>;
  connected: boolean;
}

function parseFrames(raw: string): Frame[] {
  const frames: Frame[] = [];
  for (const chunk of raw.split("\0")) {
    const text = chunk.replace(/^[\r\n]+/, "");
    if (text.trim().length === 0) continue;
    const separator = text.indexOf("\n\n");
    const head = separator >= 0 ? text.slice(0, separator) : text;
    const body = separator >= 0 ? text.slice(separator + 2) : "";
    const [command, ...headerLines] = head.split(/\r?\n/);
    const headers: Record<string, string> = {};
    for (const line of headerLines) {
      const index = line.indexOf(":");
      if (index > 0 && !(line.slice(0, index) in headers)) headers[line.slice(0, index)] = line.slice(index + 1);
    }
    frames.push({ command: command.trim(), headers, body });
  }
  return frames;
}

function serialize(command: string, headers: Record<string, string>, body = "") {
  const lines = [command, ...Object.entries(headers).map(([key, value]) => `${key}:${value}`)];
  return `${lines.join("\n")}\n\n${body}\0`;
}

export class StompBroker {
  private readonly clients = new Set<Client>();
  private messageId = 0;

  constructor(server: Server, path: string, private readonly onSubscribe?: (destination: string) => unknown) {
    const wss = new WebSocketServer({
      noServer: true,
      handleProtocols: (protocols) => {
        for (const candidate of ["v12.stomp", "v11.stomp", "v10.stomp"]) if (protocols.has(candidate)) return candidate;
        return protocols.values().next().value ?? false;
      },
    });
    server.on("upgrade", (request: IncomingMessage, socket, head) => {
      const url = new URL(request.url ?? "/", "http://localhost");
      if (url.pathname !== path && url.pathname !== `${path}/websocket`) {
        socket.destroy();
        return;
      }
      wss.handleUpgrade(request, socket, head, (ws) => this.accept(ws));
    });
  }

  get clientCount() {
    return [...this.clients].filter((c) => c.connected).length;
  }

  private accept(socket: WebSocket) {
    const client: Client = { socket, subscriptions: new Map(), connected: false };
    this.clients.add(client);
    socket.on("message", (data) => {
      for (const frame of parseFrames(data.toString())) this.handle(client, frame);
    });
    socket.on("close", () => this.clients.delete(client));
    socket.on("error", () => this.clients.delete(client));
  }

  private send(client: Client, payload: string) {
    if (client.socket.readyState === client.socket.OPEN) client.socket.send(payload);
  }

  private handle(client: Client, frame: Frame) {
    switch (frame.command) {
      case "CONNECT":
      case "STOMP":
        client.connected = true;
        this.send(client, serialize("CONNECTED", { version: "1.2", "heart-beat": "0,0", server: "DisKrak-Sandbox/1.0" }));
        break;
      case "SUBSCRIBE": {
        const id = frame.headers.id ?? String(client.subscriptions.size);
        const destination = frame.headers.destination;
        if (!destination) break;
        client.subscriptions.set(id, destination);
        const initial = this.onSubscribe?.(destination);
        if (initial !== undefined) this.deliver(client, id, destination, initial);
        break;
      }
      case "UNSUBSCRIBE":
        client.subscriptions.delete(frame.headers.id);
        break;
      case "DISCONNECT":
        if (frame.headers.receipt) this.send(client, serialize("RECEIPT", { "receipt-id": frame.headers.receipt }));
        client.connected = false;
        client.socket.close();
        break;
      default:
        break;
    }
    if (frame.headers.receipt && frame.command !== "DISCONNECT") {
      this.send(client, serialize("RECEIPT", { "receipt-id": frame.headers.receipt }));
    }
  }

  private deliver(client: Client, subscriptionId: string, destination: string, payload: unknown) {
    this.messageId += 1;
    const body = JSON.stringify(payload);
    this.send(
      client,
      serialize(
        "MESSAGE",
        {
          destination,
          subscription: subscriptionId,
          "message-id": String(this.messageId),
          "content-type": "application/json",
          "content-length": String(Buffer.byteLength(body, "utf8")),
        },
        body,
      ),
    );
  }

  publish(destination: string, payload: unknown) {
    for (const client of this.clients) {
      if (!client.connected) continue;
      for (const [id, subscribed] of client.subscriptions) {
        if (subscribed === destination) this.deliver(client, id, destination, payload);
      }
    }
  }
}
