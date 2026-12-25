import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
/** Dla monitoringu: czy aplikacja działa i czy baza odpowiada. Bez żadnych danych klas. */
export function GET() {
  try {
    db().prepare("select 1").get();
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
