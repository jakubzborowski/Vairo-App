import { NextResponse } from "next/server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

/**
 * Pobranie pliku z oddania pracy. Link podpisuje klient ZALOGOWANEJ osoby,
 * więc o dostępie decyduje polityka bucketu `market-files` (strony
 * zamówienia; moderacja wyłącznie po otwarciu sporu) — nie ten kod.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!/^[0-9a-f-]{36}\/[^/]{1,240}$/i.test(path)) {
    return NextResponse.json({ error: "invalid_path" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("market-files").createSignedUrl(path, 60, {
    download: true,
  });
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.redirect(data.signedUrl);
}
