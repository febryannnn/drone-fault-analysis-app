// Dipanggil dari Server Components: kunci API tetap di server.
const URL_ = process.env.MODAL_API_URL!;
const KEY = process.env.MODAL_API_KEY ?? "";

// fresh=true skips the 5-minute cache (used for /meta, whose model list must match the deployed backend).
export async function api<T>(path: string, fresh = false): Promise<T> {
  let last: unknown;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(`${URL_}${path}`, { headers: { "X-API-Key": KEY }, ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 300 } }), signal: AbortSignal.timeout(90000) });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      return (await r.json()) as T;
    } catch (e) { last = e; }
  }
  throw last;
}
