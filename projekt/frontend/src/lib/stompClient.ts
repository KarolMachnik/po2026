import { Client, type IMessage } from "@stomp/stompjs";

export type TopicHandler = (payload: unknown) => void;

export function resolveWebSocketUrl() {
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  if (typeof window === "undefined") return "ws://localhost:8080/ws-diskrak";
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${window.location.hostname}:8080/ws-diskrak`;
}

export function createStompClient(
  topics: Record<string, TopicHandler>,
  callbacks: { onConnect: () => void; onDisconnect: () => void },
) {
  const client = new Client({
    brokerURL: resolveWebSocketUrl(),
    reconnectDelay: 3000,
    heartbeatIncoming: 0,
    heartbeatOutgoing: 0,
    debug: () => undefined,
  });

  client.onConnect = () => {
    for (const [destination, handler] of Object.entries(topics)) {
      client.subscribe(destination, (message: IMessage) => {
        try {
          handler(JSON.parse(message.body));
        } catch {
          return;
        }
      });
    }
    callbacks.onConnect();
  };
  client.onWebSocketClose = () => callbacks.onDisconnect();
  client.onStompError = () => callbacks.onDisconnect();
  client.activate();
  return client;
}
