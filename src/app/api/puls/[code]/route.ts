import { getClass, getTeam, touch, znacznikZespolu } from "@/lib/gra";

/** Lekki sygnał „coś się zmieniło”. Nie oddaje żadnych danych klasy. */
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const row = getClass((await params).code);
  if (!row) return Response.json({ error: "brak" }, { status: 404 });
  const body = (await request.json().catch(() => ({}))) as { key?: unknown };
  let t: string | undefined;
  if (typeof body.key === "string") {
    const found = getTeam(body.key);
    if (found?.row.id === row.id) { touch(found.team.id); t = znacznikZespolu(found.team.id); }
  }
  return Response.json({ v: row.version, f: row.flow, t });
}
