"use client";

import { createContext, useContext } from "react";
import { LATWE } from "@/lib/latwe";

const Proste = createContext(false);
/** Włączony w ustawieniach klasy „Prostszy język”. */
export const ProstyJezyk = ({ on, children }: { on: boolean; children: React.ReactNode }) => <Proste.Provider value={on}>{children}</Proste.Provider>;
/** t("zdanie") oddaje prostszą wersję, jeśli jest i jeśli klasa ją włączyła. */
export function useT() {
  const on = useContext(Proste);
  return (s: string) => (on ? LATWE[s] ?? s : s);
}
/** To samo dla zdania wpisanego wprost na ekranie. */
export function T({ children, p }: { children: React.ReactNode; p?: React.ReactNode }) {
  const on = useContext(Proste), t = useT();
  if (on && p !== undefined) return <>{p}</>;
  return <>{typeof children === "string" ? t(children) : children}</>;
}
