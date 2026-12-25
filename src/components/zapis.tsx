"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Result } from "@/app/akcje";

export type Status = { kind: "idle" | "dirty" | "saving" | "saved" | "error"; message?: string };

/** Zapis sam z siebie: sekundę po ostatniej zmianie, zawsze w kolejności. */
export function useAutosave<T>(send: (value: T, base: unknown) => Promise<Result>, start: unknown, onMerged: (data: Record<string, unknown>) => void, opoznienie = 1000, zdalny?: { dane: unknown; wersja: number }) {
  // Ostatni stan, który znały i to urządzenie, i serwer. Serwer łączy zmiany względem niego.
  const base = useRef(start);
  const merged = useRef(onMerged);
  useEffect(() => { merged.current = onMerged; }, [onMerged]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const pending = useRef<{ value: T } | null>(null);
  const busy = useRef(false);
  const znana = useRef(zdalny?.wersja ?? 0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sender = useRef(send);
  useEffect(() => { sender.current = send; }, [send]);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    if (busy.current) return;
    busy.current = true;
    while (pending.current) {
      const { value } = pending.current;
      pending.current = null;
      setStatus({ kind: "saving" });
      try {
        const r = await sender.current(value, base.current);
        if (!r.error) {
          znana.current = Math.max(znana.current, r.wersja ?? 0);
          // Gdy nikt nie pisał dalej, pokazujemy połączoną wersję z drugiego urządzenia.
          if (!pending.current && r.data) { base.current = r.data; merged.current(r.data); } else base.current = value;
        }
        setStatus(r.error ? { kind: "error", message: r.error } : pending.current ? { kind: "saving" } : { kind: "saved" });
      } catch {
        // Brak sieci: trzymamy zmianę i próbujemy ponownie.
        if (!pending.current) pending.current = { value };
        setStatus({ kind: "error", message: "Nie udało się zapisać. Próbujemy ponownie." });
        timer.current = setTimeout(() => void flushRef.current(), 4000);
        break;
      }
    }
    busy.current = false;
  }, []);
  useEffect(() => { flushRef.current = flush; }, [flush]);

  // Drugie urządzenie zespołu coś zapisało. Pokazujemy to od razu, chyba że ktoś tu właśnie pisze:
  // wtedy zmiany połączy serwer przy najbliższym zapisie.
  const wersja = zdalny?.wersja ?? 0;
  const dane = useRef(zdalny?.dane);
  useEffect(() => { dane.current = zdalny?.dane; });
  useEffect(() => {
    if (wersja <= znana.current || pending.current || busy.current || !dane.current) return;
    znana.current = wersja;
    base.current = dane.current;
    merged.current(dane.current as Record<string, unknown>);
  }, [wersja]);

  const save = useCallback((value: T) => {
    pending.current = { value };
    setStatus({ kind: "dirty" });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), opoznienie);
  }, [flush, opoznienie]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (pending.current || busy.current) e.preventDefault(); };
    const schowana = () => { if (document.visibilityState === "hidden" && pending.current) void flushRef.current(); };
    document.addEventListener("visibilitychange", schowana);
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("visibilitychange", schowana); if (pending.current) void flushRef.current(); };
  }, []);
  return { status, save, flush };
}

export function Stan({ status }: { status: Status }) {
  if (status.kind === "error") return <p role="alert" className="font-bold text-bad">{status.message}</p>;
  const label = { idle: "Odpowiedzi zapisują się same.", dirty: "Zapisujemy…", saving: "Zapisujemy…", saved: "Zapisano." }[status.kind];
  return <p role="status" className={status.kind === "saved" ? "font-bold text-good" : "text-soft"}>{label}</p>;
}
