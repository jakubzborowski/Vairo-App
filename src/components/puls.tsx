"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Odświeża ekran, gdy nauczyciel zmieni rundę (team) albo gdy zmieni się cokolwiek (nauczyciel). */
export function Puls({ code, version, flow, teamKey }: { code: string; version: number; flow: number; teamKey?: string }) {
  const router = useRouter();
  const seen = useRef(teamKey ? flow : version);
  const [offline, setOffline] = useState(false);
  useEffect(() => { seen.current = teamKey ? flow : version; }, [teamKey, flow, version]);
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
        const data = (await res.json()) as { v: number; f: number };
        const next = teamKey ? data.f : data.v;
        if (next !== seen.current) { seen.current = next; router.refresh(); }
      } catch {
        if (!stop && ++fails >= 2) setOffline(true);
      }
    };
    void tick();
    const id = setInterval(tick, 3000);
    return () => { stop = true; clearInterval(id); };
  }, [code, teamKey, router]);
  if (!offline) return null;
  return <p role="status" className="no-print fixed inset-x-0 bottom-0 z-40 bg-bad px-4 py-3 text-center font-bold text-white">Brak połączenia z serwerem. Nie zamykajcie strony, spróbujemy ponownie.</p>;
}
