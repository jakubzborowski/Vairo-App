import { firmName, viewClass } from "@/lib/gra";
import { teacherRow } from "@/lib/sesja";

/** Cudzysłowy dla arkusza; znak na początku zabezpiecza przed wpisem, który arkusz uznałby za formułę. */
const cell = (v: string | number) => {
  const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const row = await teacherRow((await params).code);
  if (!row) return new Response("Otwórz klasę hasłem.", { status: 403 });
  const c = viewClass(row);
  const rows = c.gra !== "firma" ? [["Zespół", "Osoby", "Zadania (0-70)", "Decyzje (0-30)", "Razem", ...(c.gra === "pieniadze" ? ["Konto Mai"] : [])], ...c.teams.map((t) => [t.name, t.size, t.evidence, t.market, t.total, ...(c.gra === "pieniadze" ? [t.skutki.at(-1)?.konto ?? ""] : [])])] : [["Zespół", "Firma", "Osoby", "Dowody (0-40)", "Rynek (0-40)", "Finał (0-20)", "Razem", "Stan konta"], ...c.teams.map((t) => [t.name, firmName(t), t.size, t.evidence, t.market, t.final, t.total, t.months.at(-1)?.after.cash ?? ""])];
  return new Response("\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="punkty-${c.code}.csv"`, "Cache-Control": "no-store" } });
}
