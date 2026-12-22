// Proxy GET ke Modal; X-API-Key tidak pernah dikirim ke browser.
const ALLOWED = /^(health|meta|flights|demo(\/\d+)?|reports\/(performance|importance))$/;

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const p = path.join("/");
  if (!ALLOWED.test(p)) return Response.json({ detail: "not found" }, { status: 404 });
  const u = new URL(req.url);
  try {
    const r = await fetch(`${process.env.MODAL_API_URL}/${p}${u.search}`, {
      headers: { "X-API-Key": process.env.MODAL_API_KEY ?? "" }, signal: AbortSignal.timeout(90000),
    });
    return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "API unreachable" }, { status: 502 });
  }
}
