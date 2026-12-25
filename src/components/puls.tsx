"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Odświeża ekran, gdy nauczyciel zmieni rundę albo drugie urządzenie zespołu coś zapisze (zespół), albo gdy zmieni się cokolwiek (nauczyciel). */
export function Puls({ code, version, flow, teamKey, praca }: { code: string; version: number; flow: number; teamKey?: string; praca?: string }) {
  const router = useRouter();
  const seen = useRef(teamKey ? `${flow}/${praca}` : String(version));
  const [offline, setOffline] = useState(false);
  useEffect(() => { seen.current = teamKey ? `${flow}/${praca}` : String(version); }, [teamKey, flow, version, praca]);
  useEffect(() => {
    let stop = false;
    let fails = 0;
    const tick = async () => {
      try {
        const res = await fetch(`/api/puls/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: teamKey }), cache: "no-store" });
        if (stop) return;
        fails = 0;
        setOffline(false);
        if (res.status === 404) { router.refresh(); return; }
        const data = (await res.json()) as { v: number; f: number; t?: string };
        const next = teamKey ? `${data.f}/${data.t}` : String(data.v);
        if (next !== seen.current) { seen.current = next; router.refresh(); }
      } catch {
        if (!stop && ++fails >= 2) setOffline(true);
      }
    };
    void tick();
    const id = setInterval(tick, teamKey ? 2000 : 3000);
    return () => { stop = true; clearInterval(id); };
  }, [code, teamKey, router]);
  if (!offline) return null;
  return <p role="status" className="no-print fixed inset-x-0 bottom-0 z-40 bg-bad px-4 py-3 text-center font-bold text-white">Brak połączenia z serwerem. Nie zamykajcie strony, spróbujemy ponownie.</p>;
}
