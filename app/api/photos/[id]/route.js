import { local } from "../../../../lib/store";
import fs from "node:fs/promises";
export async function GET(req, { params }) {
  const { id } = await params;
  if (local && /^[a-f0-9-]{36}$/.test(id)) {
    try {
      return new Response(await fs.readFile(".local/photos/" + id + ".webp"), {
        headers: { "Content-Type": "image/webp" },
      });
    } catch {}
  }
  return new Response(null, { status: 404 });
}
