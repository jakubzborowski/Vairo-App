/** Przy starcie serwera i potem co 6 godzin usuwamy klasy, których nikt nie używa. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { sprzatnij } = await import("./lib/porzadki");
  const raz = () => {
    try {
      const n = sprzatnij();
      if (n) console.log(`[vairo-szkoly] usunięte nieużywane klasy: ${n}`);
    } catch (e) { console.error("[vairo-szkoly] sprzątanie", e); }
  };
  raz();
  setInterval(raz, 6 * 3_600_000).unref();
}
