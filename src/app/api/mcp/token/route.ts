import { mintToken, parseGrant } from "@/lib/hire/token";

/** Issues a sandbox token with the scopes and spending limit the visitor chose. */
export async function POST(request: Request) {
  const grant = parseGrant(await request.json().catch(() => null));
  if (!grant) return Response.json({ error: "Send scopes (search, hire, pay) and a limit in CLP." }, { status: 400 });
  return Response.json(mintToken(grant), { headers: { "Cache-Control": "no-store" } });
}
