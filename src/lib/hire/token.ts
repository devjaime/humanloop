import { createHmac, timingSafeEqual } from "node:crypto";
import { MAX_PRICE } from "./engine.ts";
import { SCOPES } from "./types.ts";
import type { Grant, Scope } from "./types.ts";

// Server only. Tokens are self-contained because the sandbox has no database:
// hl_test_<scopes><limit>.<expiry>.<signature>

const PREFIX = "hl_test_";
export const TOKEN_TTL_SECONDS = 24 * 60 * 60;

// Without HIRE_TOKEN_SECRET the key is public. That is acceptable only because
// the sandbox guards nothing of value; set the variable before it ever does.
const secret = () => process.env.HIRE_TOKEN_SECRET || "humanloop-public-sandbox-key";

const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url").slice(0, 27);

export function parseGrant(input: unknown): Grant | null {
  if (typeof input !== "object" || input === null) return null;
  const { scopes, limit } = input as Record<string, unknown>;
  if (!Array.isArray(scopes) || scopes.length === 0 || !scopes.every((s) => SCOPES.includes(s as Scope))) return null;
  if (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > MAX_PRICE) return null;
  return { scopes: SCOPES.filter((s) => scopes.includes(s)), limit };
}

export function mintToken(grant: Grant, now = Date.now()): { token: string; expiresAt: number } {
  const expiresAt = Math.floor(now / 1000) + TOKEN_TTL_SECONDS;
  const body = `${grant.scopes.map((s) => s[0]).join("")}${grant.limit}.${expiresAt.toString(36)}`;
  return { token: `${PREFIX}${body}.${sign(body)}`, expiresAt };
}

export function readToken(token: string, now = Date.now()): Grant | null {
  const match = /^hl_test_(([a-z]+)(\d{1,7})\.([0-9a-z]+))\.([\w-]{27})$/.exec(token);
  if (!match) return null;
  const [, body, letters, limit, expiry, signature] = match;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(sign(body)))) return null;
  if (parseInt(expiry, 36) * 1000 <= now) return null;
  return { scopes: SCOPES.filter((s) => letters.includes(s[0])), limit: Number(limit) };
}
