import {readRequestText,RequestBodyError} from "@/lib/security/request-body.mjs";
import { NextRequest } from "next/server";

const actions = new Set(["config", "status", "subscribe", "confirm", "unsubscribe", "session"]);

async function proxy(request: NextRequest, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (!actions.has(action)) return Response.json({ error: "Not found" }, { status: 404 });
  const forget = action === "session" && request.method === "DELETE";
  if (request.method !== "GET" && !(action === "unsubscribe" && request.nextUrl.searchParams.has("token"))) {
    if (request.headers.get("origin") !== request.nextUrl.origin) return Response.json({ error: "Please use the form on this website" }, { status: 403 });
  }
  const target = new URL(`/api/notifications/${action}`, process.env.NOTIFICATIONS_API_URL || "https://notifications.infirals.in");
  target.search = request.nextUrl.search;
  try {
    if (Number(request.headers.get("content-length") || 0) > 4096) return Response.json({ error: "Request too large" }, { status: 413 });
    const body = request.method === "GET" ? undefined : await readRequestText(request,4096);
    if (body && body.length > 4096) return Response.json({ error: "Request too large" }, { status: 413 });
    const headers = new Headers();
    for (const name of ["cookie", "origin", "content-type"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    // The proxy has validated the browser origin; the Worker only trusts the production site origin.
    if (request.method !== "GET" && !request.nextUrl.searchParams.has("token")) headers.set("origin", "https://infirals.in");
    const response = await fetch(target, { method: request.method, headers, body, cache: "no-store", signal: AbortSignal.timeout(40000), redirect: "error" });
    const outgoing = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" });
    const cookie = response.headers.get("set-cookie");
    if (cookie) outgoing.set("Set-Cookie", cookie);
    if (forget) return Response.json({ status: "none" }, { headers: { "Cache-Control": "no-store", "Set-Cookie": "infirals_notify=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" } });
    return new Response(await response.text(), { status: response.status, headers: outgoing });
  } catch (error) {
    if(error instanceof RequestBodyError)return Response.json({error:"Request too large"},{status:error.status,headers:{"Cache-Control":"private, no-store"}});
    if (forget) return Response.json({ status: "none" }, { headers: { "Cache-Control": "no-store", "Set-Cookie": "infirals_notify=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" } });
    return Response.json({ error: "Notifications are temporarily unavailable. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export const GET = proxy;
export const POST = proxy;
export const DELETE = proxy;
