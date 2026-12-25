"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import * as gra from "@/lib/gra";
import { pokazowa } from "@/lib/pokaz";
import { clearTeacher, setTeacher, teacherRow } from "@/lib/sesja";

export type Result = { error?: string; ok?: boolean; data?: Record<string, unknown>; wersja?: number };

function fail(error: unknown): Result {
  if (error instanceof gra.GameError) return { error: error.message };
  console.error("[vairo-szkoly]", error);
  return { error: "Coś poszło nie tak i nic nie zostało zapisane. Spróbujcie jeszcze raz." };
}

export async function dolacz(_: Result, form: FormData): Promise<Result> {
  let key: string;
  try {
    key = form.get("numer") !== null
      ? gra.returnTeam(form.get("kod"), form.get("numer"))
      : gra.joinTeam(form.get("kod"), form.get("nazwa"), form.get("osoby"));
  } catch (e) { return fail(e); }
  redirect(`/gra/${key}`);
}

export async function nowaKlasa(_: Result, form: FormData): Promise<Result> {
  let made;
  try { gra.sprawdzKod(form.get("dostep")); gra.hamulec("klasa"); made = gra.createClass(form.get("nazwa"), form.get("haslo"), form.get("szkola"), form.get("proste") === "tak", form.get("gra")); } catch (e) { return fail(e); }
  await setTeacher(made.code, made.token);
  redirect(`/nauczyciel/${made.code}`);
}
export async function otworzKlase(_: Result, form: FormData): Promise<Result> {
  let made;
  try { made = gra.openClass(form.get("kod"), form.get("haslo")); } catch (e) { return fail(e); }
  await setTeacher(made.code, made.token);
  redirect(`/nauczyciel/${made.code}`);
}
export async function klasaPokazowa(_: Result, form: FormData): Promise<Result> {
  let made;
  try { gra.hamulec("pokaz"); made = pokazowa(String(form.get("runda") ?? "")); gra.oznaczPokazowa(made.code); } catch (e) { return fail(e); }
  await setTeacher(made.code, made.token);
  redirect(`/nauczyciel/${made.code}`);
}

export async function ruch(code: string, what: "start" | "koniec" | "cofnij" | "ranking" | "pauza"): Promise<Result> {
  try {
    const row = await teacherRow(code);
    if (!row) return { error: "Sesja wygasła. Otwórz klasę ponownie hasłem." };
    if (what === "start") gra.startRound(row);
    else if (what === "koniec") gra.closeRound(row);
    else if (what === "cofnij") gra.undo(row);
    else if (what === "pauza") gra.pause(row);
    else if (what === "ranking") gra.toggleRank(row);
    refresh();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function zespolAkcja(code: string, teamId: number, what: "popraw" | "przyjmij" | "opinia" | "usun", round = 0, value = ""): Promise<Result> {
  try {
    const row = await teacherRow(code);
    if (!row) return { error: "Sesja wygasła. Otwórz klasę ponownie hasłem." };
    if (what === "popraw") gra.sendBack(row, teamId, round, value);
    else if (what === "przyjmij") gra.acceptWork(row, teamId, round);
    else if (what === "opinia") gra.saveOpinion(row, teamId, value);
    else if (what === "usun") gra.removeTeam(row, teamId);
    if (what !== "opinia") refresh();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function ustawienia(code: string, _: Result, form: FormData): Promise<Result> {
  try {
    const row = await teacherRow(code);
    if (!row) return { error: "Sesja wygasła. Otwórz klasę ponownie hasłem." };
    gra.saveSettings(row, form.get("szkola"), form.get("zawod"), form.get("proste") === "tak", form.get("ukr") === "tak");
    refresh();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function usunKlase(code: string, _: Result, form: FormData): Promise<Result> {
  try {
    const row = await teacherRow(code);
    if (!row) return { error: "Sesja wygasła. Otwórz klasę ponownie hasłem." };
    gra.deleteClass(row, form.get("potwierdz"));
  } catch (e) { return fail(e); }
  await clearTeacher(code);
  redirect("/nauczyciel");
}

export async function zapisz(key: string, round: number, data: unknown, base: unknown): Promise<Result> {
  try { const d = gra.saveWork(key, round, data, base); return { ok: true, data: d, wersja: gra.wersjaWpisu(gra.getTeam(key)!.team.id, round) }; } catch (e) { return fail(e); }
}
export async function poprawione(key: string, round: number): Promise<Result> {
  try { gra.markFixed(key, round); refresh(); return { ok: true }; } catch (e) { return fail(e); }
}
export async function zapiszDecyzje(key: string, round: number, data: unknown, base: unknown): Promise<Result> {
  try { const d = gra.saveDecision(key, round, data, base); return { ok: true, data: d, wersja: gra.wersjaWpisu(gra.getTeam(key)!.team.id, round) }; } catch (e) { return fail(e); }
}
export async function glosuj(key: string, ids: number[]): Promise<Result> {
  try { gra.vote(key, ids); refresh(); return { ok: true }; } catch (e) { return fail(e); }
}
