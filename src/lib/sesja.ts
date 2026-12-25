import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { uzyta } from "./porzadki";
import { boardKey, getClass, isTeacher, normCode, viewClass, type ClassRow } from "./gra";

const name = (code: string) => `vs_${code}`;

export async function setTeacher(code: string, token: string) {
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(name(code), token, { httpOnly: true, sameSite: "lax", secure: https, path: "/", maxAge: 60 * 60 * 24 * 300 });
}
export async function clearTeacher(code: string) {
  (await cookies()).delete(name(code));
}

/** Każda akcja i każdy ekran nauczyciela przechodzi przez tę funkcję. */
export async function teacherRow(codeRaw: string): Promise<ClassRow | null> {
  const code = normCode(codeRaw);
  const row = getClass(code);
  if (!isTeacher(row, (await cookies()).get(name(code))?.value)) return null;
  uzyta(row);
  return row;
}
export async function requireClass(codeRaw: string) {
  const code = normCode(codeRaw);
  if (!getClass(code)) notFound();
  const row = await teacherRow(code);
  if (!row) redirect(`/nauczyciel?kod=${code}`);
  return viewClass(row);
}
/** Tablica na rzutniku: hasło nauczyciela albo sam klucz do tablicy z adresu. */
export async function requireBoard(codeRaw: string, klucz: unknown) {
  const row = getClass(normCode(codeRaw));
  return row && klucz === boardKey(row) ? viewClass(row) : requireClass(codeRaw);
}
export async function myClasses() {
  const all = (await cookies()).getAll().filter((c) => c.name.startsWith("vs_"));
  return all.flatMap((c) => {
    const row = getClass(c.name.slice(3));
    return isTeacher(row, c.value) ? [row] : [];
  }).sort((a, b) => b.created_at - a.created_at);
}
