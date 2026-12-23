import { DurableObject } from "cloudflare:workers";
import type { Env } from "./env";

export interface RoomMessage {
  id: string;
  room: string;
  userId: string;
  name: string;
  body: string;
  ts: number;
}

const MAX_HISTORY = 200;
const MAX_BODY = 4000;

/**
 * One ChatRoom Durable Object per room id. It holds the live WebSocket
 * connections (with hibernation) and the recent message history.
 */
export class ChatRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/messages") {
      const history = (await this.ctx.storage.get<RoomMessage[]>("history")) ?? [];
      return Response.json({ messages: history });
    }

    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("Expected a WebSocket upgrade", { status: 426 });
      }
      const userId = url.searchParams.get("userId");
      const name = url.searchParams.get("name") || "Member";
      const room = url.searchParams.get("room") || "general";
      if (!userId) return new Response("Missing user", { status: 401 });

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      // Hibernation API: Cloudflare keeps the socket open and wakes the object on messages.
      this.ctx.acceptWebSocket(server, [userId]);
      server.serializeAttachment({ userId, name, room });

      const history = (await this.ctx.storage.get<RoomMessage[]>("history")) ?? [];
      server.send(JSON.stringify({ type: "history", messages: history }));
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response("Not found", { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== "string") return;
    const meta = ws.deserializeAttachment() as { userId: string; name: string; room: string } | null;
    if (!meta) return;

    let body = "";
    try {
      const data = JSON.parse(raw) as { type?: string; body?: unknown };
      if (data.type === "ping") {
        ws.send(JSON.stringify({ type: "pong", ts: Date.now() }));
        return;
      }
      if (data.type !== "message" || typeof data.body !== "string") return;
      body = data.body.trim();
    } catch {
      return;
    }
    if (!body || body.length > MAX_BODY) {
      ws.send(JSON.stringify({ type: "error", message: `Message must be 1-${MAX_BODY} characters.` }));
      return;
    }

    const message: RoomMessage = {
      id: crypto.randomUUID(),
      room: meta.room,
      userId: meta.userId,
      name: meta.name,
      body,
      ts: Date.now(),
    };

    const history = (await this.ctx.storage.get<RoomMessage[]>("history")) ?? [];
    history.push(message);
    await this.ctx.storage.put("history", history.slice(-MAX_HISTORY));

    const payload = JSON.stringify({ type: "message", message });
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(payload);
      } catch {
        // The socket is closed; Cloudflare cleans it up on its own.
      }
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    try {
      ws.close();
    } catch {
      // Already closed.
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    try {
      ws.close();
    } catch {
      // Already closed.
    }
  }
}
