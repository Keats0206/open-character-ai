import { Gravity } from "@gravity-ai/api";
import { adsAllowedInRegion, isAdSafe, redact } from "./gravity-privacy";

// Gravity contextual ads. Server-only: reads GRAVITY_API_KEY from env.
// Test ads (no billing) unless GRAVITY_PRODUCTION=true.
const gravity = process.env.GRAVITY_API_KEY
  ? new Gravity({
      production: process.env.GRAVITY_PRODUCTION === "true",
      timeoutMs: 2500,
      alwaysReturn: true, // test mode only: the SDK ignores this in production
    })
  : null;

const PLACEMENT_ID = process.env.GRAVITY_PLACEMENT_ID || "chat_below_response";

// Show an ad at most once every N assistant replies.
export const AD_EVERY_N_REPLIES = Number(process.env.GRAVITY_AD_EVERY_N || 3);

export function isGravityEnabled() {
  return Boolean(gravity);
}

/**
 * Fetch one below-response ad for a chat turn. Never throws; resolves to an ad or null.
 * @param {Request} req - the incoming Next.js request (for end-user IP / UA headers)
 * @param {object} body - parsed request body (may carry gravity_context from the client)
 * @param {{role: string, content: string}[]} messages - recent conversation
 */
export async function fetchChatAd(req, body, messages) {
  if (!gravity || !adsAllowedInRegion(req.headers)) return null;
  try {
    const turns = messages.filter((m) => m.content && (m.role === "user" || m.role === "assistant"));
    if (!turns.length || !(await isAdSafe(turns.map((m) => m.content).join("\n\n")))) return null;
    const incoming = {
      body: { gravity_context: body?.gravity_context },
      headers: Object.fromEntries([...req.headers.entries()].filter(([k]) => ["user-agent","x-forwarded-for","accept-language"].includes(k))),
    };
    const { ads, status, error } = await gravity.getAds(
      incoming,
      turns.map((m) => ({ role: m.role, content: redact(m.content) })),
      [{ placement: "below_response", placement_id: PLACEMENT_ID }]
    );
    if (error && status !== 204) console.warn("[GRAVITY]", status, error);
    return ads?.[0] || null;
  } catch (err) {
    console.warn("[GRAVITY_ERROR]", err?.message);
    return null;
  }
}
