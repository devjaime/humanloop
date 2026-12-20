import { StatelessBackend } from "@/lib/hire/engine";
import { DEFAULT_GRANT, handleRpc } from "@/lib/hire/mcp";
import { readToken } from "@/lib/hire/token";

// MCP server over Streamable HTTP, stateless: every POST is answered with plain
// JSON and there is no SSE stream to open. Works as a connector (URL only) or
// with "Authorization: Bearer hl_test_...".

const MAX_BODY = 64 * 1024;

// Any origin may call it: there are no cookies or sessions to abuse.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id",
};

const rpcError = (status: number, code: number, message: string, headers: Record<string, string> = {}) =>
  Response.json({ jsonrpc: "2.0", id: null, error: { code, message } }, { status, headers: { ...CORS, ...headers } });

const backend = new StatelessBackend();

export async function POST(request: Request) {
  const header = request.headers.get("authorization");
  const grant = header === null ? DEFAULT_GRANT : readToken(header.replace(/^Bearer\s+/i, ""));
  if (!grant) return rpcError(401, -32001, "Invalid or expired token", { "WWW-Authenticate": 'Bearer error="invalid_token"' });

  const body = await request.text();
  if (body.length > MAX_BODY) return rpcError(413, -32600, "Request too large");

  let message: unknown;
  try {
    message = JSON.parse(body);
  } catch {
    return rpcError(400, -32700, "Parse error");
  }

  const locale = new URL(request.url).searchParams.get("lang") === "es" ? "es" : "en";
  const response = handleRpc(message, { backend, grant, locale });
  if (!response) return new Response(null, { status: 202, headers: CORS });
  return Response.json(response, { status: response.error?.code === -32600 ? 400 : 200, headers: CORS });
}

export const GET = () => rpcError(405, -32000, "Use POST", { Allow: "POST, OPTIONS" });
export const DELETE = GET;
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
