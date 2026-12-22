import { createHash, createHmac } from "node:crypto";

// Token HMAC 5 menit untuk unggahan ULog langsung dari browser ke Modal (body Vercel dibatasi ~4,5 MB).
// Format sama dengan backend/uavfault/tokens.py. Kunci tidak dikirim ke browser; hanya token dan URL publik API.
const SAFE = /^[A-Za-z0-9_-]{1,32}$/;
const b64 = (b: Buffer) => b.toString("base64url");

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { domain?: string; status?: string } | null;
  // status is empty for models that do not take the maneuver status as input
  if (!body?.domain || !SAFE.test(body.domain) || (body.status && !SAFE.test(body.status)))
    return Response.json({ detail: "domain is required" }, { status: 422 });
  const apiKey = process.env.MODAL_API_KEY;
  if (!apiKey || !process.env.MODAL_API_URL) return Response.json({ detail: "server is not configured" }, { status: 500 });
  const secret = createHash("sha256").update(`uavfault-upload-token|${apiKey}`).digest("hex"); // sama dengan tokens.signing_key
  const payload = b64(Buffer.from(JSON.stringify({ domain: body.domain, status: body.status ?? "", exp: Math.floor(Date.now() / 1000) + 300 })));
  const sig = b64(createHmac("sha256", secret).update(payload).digest());
  return Response.json({ token: `${payload}.${sig}`, url: process.env.MODAL_API_URL, expires_in: 300 });
}
