import { auth, trustedOrigins } from "./auth";
import { ChatRoom } from "./chat";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, type Env } from "./env";

export { ChatRoom };

const ROOM_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return Response.json(data, { status, headers });
}

/** Allow only the site origins listed in APP_ORIGINS. */
function corsHeaders(request: Request, env: Env): Headers {
  const h = new Headers();
  const origin = request.headers.get("Origin");
  if (origin && trustedOrigins(env).includes(origin)) {
    h.set("Access-Control-Allow-Origin", origin);
    h.set("Access-Control-Allow-Credentials", "true");
    h.set("Vary", "Origin");
  }
  return h;
}

function withCors(request: Request, env: Env, response: Response): Response {
  const out = new Response(response.body, response);
  corsHeaders(request, env).forEach((value, key) => out.headers.set(key, value));
  return out;
}

function preflight(request: Request, env: Env): Response {
  const h = corsHeaders(request, env);
  h.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  h.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-captcha-response");
  h.set("Access-Control-Max-Age", "86400");
  return new Response(null, { status: 204, headers: h });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") return preflight(request, env);

    try {
      if (path === "/" && request.method === "GET") {
        return withCors(
          request,
          env,
          json({
            name: "spawn",
            ok: true,
            endpoints: {
              health: "GET /api/health",
              auth: "/api/auth/* (Better Auth)",
              me: "GET /api/me",
              files: "POST /api/files (multipart field `file`), GET /api/files/<key>",
              chat: "WS /api/rooms/<roomId>/ws, GET /api/rooms/<roomId>/messages",
            },
          })
        );
      }

      if (path === "/api/health" && request.method === "GET") {
        const db = await env.DB.prepare("select 1 as ok").first<{ ok: number }>();
        const files = await env.FILES.list({ limit: 1 });
        return withCors(
          request,
          env,
          json({
            ok: db?.ok === 1,
            services: { d1: db?.ok === 1, r2: Boolean(files) },
            time: new Date().toISOString(),
          })
        );
      }

      if (path.startsWith("/api/auth/")) {
        return withCors(request, env, await auth.handler(request));
      }

      if (path === "/api/me" && request.method === "GET") {
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session) return withCors(request, env, json({ error: "Not signed in" }, 401));
        return withCors(request, env, json({ user: session.user, session: { expiresAt: session.session.expiresAt } }));
      }

      // ---- Files (R2) -----------------------------------------------------
      if (path === "/api/files" && request.method === "POST") {
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session) return withCors(request, env, json({ error: "Not signed in" }, 401));

        const form = await request.formData();
        const file = form.get("file");
        if (!(file instanceof File)) {
          return withCors(request, env, json({ error: "Send the file in a form field named `file`." }, 400));
        }
        if (file.size === 0) return withCors(request, env, json({ error: "The file is empty." }, 400));
        if (file.size > MAX_UPLOAD_BYTES) {
          return withCors(request, env, json({ error: "Files must be 10 MB or smaller." }, 413));
        }
        const ext = ALLOWED_UPLOAD_TYPES[file.type];
        if (!ext) {
          return withCors(
            request,
            env,
            json({ error: "Only PNG, JPEG, WebP, GIF and PDF files are allowed." }, 415)
          );
        }
        const key = `uploads/${session.user.id}/${crypto.randomUUID()}.${ext}`;
        await env.FILES.put(key, await file.arrayBuffer(), {
          httpMetadata: { contentType: file.type },
          customMetadata: { uploader: session.user.id, name: file.name.slice(0, 200) },
        });
        return withCors(
          request,
          env,
          json({ key, name: file.name, type: file.type, size: file.size }, 201)
        );
      }

      if (path.startsWith("/api/files/") && (request.method === "GET" || request.method === "HEAD")) {
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session) return withCors(request, env, json({ error: "Not signed in" }, 401));
        const key = decodeURIComponent(path.slice("/api/files/".length));
        if (!key.startsWith("uploads/")) return withCors(request, env, json({ error: "Not found" }, 404));
        const object = request.method === "HEAD" ? await env.FILES.head(key) : await env.FILES.get(key);
        if (!object) return withCors(request, env, json({ error: "Not found" }, 404));
        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set("etag", object.httpEtag);
        headers.set("cache-control", "private, max-age=3600");
        return withCors(request, env, new Response(request.method === "HEAD" ? null : (object as R2ObjectBody).body, { headers }));
      }

      // ---- Chat rooms (Durable Objects) -----------------------------------
      const roomMatch = path.match(/^\/api\/rooms\/([^/]+)\/(ws|messages)$/);
      if (roomMatch) {
        const roomId = roomMatch[1]!;
        const action = roomMatch[2]!;
        if (!ROOM_RE.test(roomId)) return withCors(request, env, json({ error: "Bad room id" }, 400));

        const session = await auth.api.getSession({ headers: request.headers });
        if (!session) return withCors(request, env, json({ error: "Not signed in" }, 401));

        const stub = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(roomId));

        if (action === "messages") {
          if (request.method !== "GET") return withCors(request, env, json({ error: "Method not allowed" }, 405));
          return withCors(request, env, await stub.fetch("https://room/messages"));
        }

        // WebSocket upgrade
        if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
          return withCors(request, env, json({ error: "Send a WebSocket upgrade request." }, 426));
        }
        const target = new URL("https://room/ws");
        target.searchParams.set("room", roomId);
        target.searchParams.set("userId", session.user.id);
        target.searchParams.set("name", session.user.name || session.user.email.split("@")[0] || "Member");
        return stub.fetch(new Request(target, request));
      }

      return withCors(request, env, json({ error: "Not found" }, 404));
    } catch (error) {
      console.error("Unhandled error", error);
      return withCors(request, env, json({ error: "Server error" }, 500));
    }
  },
} satisfies ExportedHandler<Env>;
