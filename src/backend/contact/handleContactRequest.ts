import { jsonResponse } from "@/backend/http";
import type { ContactRequest, Env } from "@/backend/types";
import { sendDiscordMessage } from "@/backend/contact/discord";
import { contactLimits } from "@/lib/contactLimits";

const maxBodyBytes = 16_384;

export async function handleContactRequest(request: Request, env: Env) {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return jsonResponse({ error: "Origin not allowed." }, 403);
  }
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return jsonResponse({ error: "Expected a JSON request." }, 415);
  }

  try {
    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const { success } = await env.CONTACT_RATE_LIMIT.limit({ key: ip });
    if (!success) {
      return Response.json({ error: "Too many submissions. Try again in a minute." }, {
        status: 429,
        headers: { "Retry-After": "60" }
      });
    }

    const body = await readContactBody(request);
    if (body === undefined) {
      return jsonResponse({ error: "Request body is too large." }, 413);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ error: "Invalid request body." }, 400);
    }

    const data = body as Record<string, unknown>;
    const contact = validateContact(data);
    if (!contact) {
      return jsonResponse({ error: "Enter a valid email and complete all fields within their length limits." }, 400);
    }

    if (env.TURNSTILE_SECRET_KEY) {
      const token = data.turnstileToken;
      if (typeof token !== "string" || !token || token.length > 2048 ||
          !await verifyTurnstile(token, env.TURNSTILE_SECRET_KEY)) {
        return jsonResponse({ error: "Complete the verification and try again." }, 400);
      }
    }

    if (!env.DISCORD_WEBHOOK_URL) {
      throw new Error("Discord webhook is missing.");
    }

    await sendDiscordMessage(contact, env.DISCORD_WEBHOOK_URL);
    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse({ error: "Unable to send contact message. Please try again later." }, 502);
  }
}

async function readContactBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get("Content-Length")) > maxBodyBytes) return undefined;
  if (!request.body) return null;

  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBodyBytes);
  let length = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > maxBodyBytes) {
        await reader.cancel();
        return undefined;
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length)));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function validateContact(data: Record<string, unknown>): ContactRequest | null {
  if (typeof data.name !== "string" || typeof data.email !== "string" || typeof data.message !== "string") return null;
  const name = data.name.trim();
  const email = data.email.trim();
  const message = data.message.trim();

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (name.length > contactLimits.name || email.length > contactLimits.email ||
      message.length > contactLimits.message) return null;
  return { name, email, message };
}

async function verifyTurnstile(token: string, secret: string) {
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token })
  });
  if (!response.ok) throw new Error("Turnstile verification is unavailable.");
  const result = await response.json() as { success?: boolean; action?: string };
  return result.success === true && result.action === "contact";
}
