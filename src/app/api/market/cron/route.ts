import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { sendDueEmails, settleDueMoney } from "@/lib/market/money";

/**
 * Cron marketplace (Vercel Cron, `vercel.json`). Zabezpieczenie dla tego,
 * czego nie dało się zrobić od razu po zdarzeniu:
 *   • `market_tick()` — wygasanie zleceń, przypomnienia, automatyczna
 *     akceptacja (pg_cron robi to samo co 15 minut, jeśli jest włączony);
 *   • transfery i zwroty Stripe, które czekają (automatyczna akceptacja,
 *     nieudane próby);
 *   • maile z kolejki.
 *
 * Vercel wysyła `Authorization: Bearer $CRON_SECRET`. Bez sekretu albo
 * klucza serwisowego endpoint nic nie robi.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const service = createServiceClient();
  if (!service) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const tick = await service.rpc("market_tick");
  if (tick.error) console.error("[market] tick", tick.error.message);
  const money = await settleDueMoney(service);
  const emails = await sendDueEmails(service);

  return NextResponse.json({ tick: tick.data ?? null, ...money, emails });
}
