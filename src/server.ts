import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;
const SESSION_COOKIE = "discotop_session";
const OAUTH_STATE_COOKIE = "discotop_oauth_state";

type RuntimeEnv = {
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
  DISCORD_REDIRECT_URI?: string;
};

function envValue(env: RuntimeEnv, key: keyof RuntimeEnv): string | undefined {
  return env[key] ?? (typeof process !== "undefined" ? process.env[key] : undefined);
}

function cookieValue(request: Request, name: string): string | undefined {
  const cookies = request.headers.get("cookie") ?? "";
  return cookies.split(";").map((value) => value.trim()).find((value) => value.startsWith(`${name}=`))?.slice(name.length + 1);
}

function randomString(length = 32): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function base64Url(value: string): string {
  return btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function parseBase64Url(value: string): string {
  return atob(value.replace(/-/g, "+").replace(/_/g, "/"));
}

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function createSession(value: unknown, secret: string): Promise<string> {
  const payload = base64Url(JSON.stringify(value));
  return `${payload}.${await sign(payload, secret)}`;
}

async function readSession(value: string | undefined, secret: string): Promise<any | null> {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  if (signature !== await sign(payload, secret)) return null;
  try {
    return JSON.parse(parseBase64Url(payload));
  } catch {
    return null;
  }
}

function sessionCookie(value: string, maxAge = 60 * 60 * 24 * 30): string {
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

async function handleDiscordAuth(request: Request, env: RuntimeEnv): Promise<Response | null> {
  const url = new URL(request.url);
  const clientId = envValue(env, "DISCORD_CLIENT_ID");
  const secret = envValue(env, "DISCORD_CLIENT_SECRET");
  const redirectUri = envValue(env, "DISCORD_REDIRECT_URI");
  if (url.pathname === "/api/auth/session") {
    const session = await readSession(cookieValue(request, SESSION_COOKIE), secret ?? "");
    return Response.json(session);
  }
  if (url.pathname === "/api/auth/logout") {
    return new Response(null, { status: 204, headers: { "Set-Cookie": sessionCookie("", 0) } });
  }
  if (!clientId || !secret || !redirectUri) return null;
  if (url.pathname === "/auth/discord") {
    const state = randomString();
    const authorize = new URL("https://discord.com/oauth2/authorize");
    authorize.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "identify email",
      state,
      prompt: "consent",
    }).toString();
    return new Response(null, {
      status: 302,
      headers: {
        Location: authorize.toString(),
        "Set-Cookie": `${OAUTH_STATE_COOKIE}=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      },
    });
  }
  if (url.pathname === "/auth/callback") {
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const savedState = cookieValue(request, OAUTH_STATE_COOKIE);
    if (!code || !state || !savedState || state !== savedState) {
      return new Response("Invalid OAuth callback", { status: 400 });
    }
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: secret,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });
    if (!tokenResponse.ok) return new Response("Discord authorization failed", { status: 401 });
    const tokens = await tokenResponse.json() as { access_token?: string };
    if (!tokens.access_token) return new Response("Discord authorization failed", { status: 401 });
    const userResponse = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!userResponse.ok) return new Response("Discord user lookup failed", { status: 401 });
    const user = await userResponse.json() as { id: string; username: string; email?: string; avatar?: string | null };
    const avatarUrl = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : null;
    const cookie = await createSession({ user: { id: user.id, username: user.username, email: user.email, avatarUrl } }, secret);
    return new Response(null, {
      status: 302,
      headers: {
        Location: "/",
        "Set-Cookie": sessionCookie(cookie),
      },
    });
  }
  return null;
}

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const discordResponse = await handleDiscordAuth(request, (env ?? {}) as RuntimeEnv);
      if (discordResponse) return discordResponse;
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
