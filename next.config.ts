import type { NextConfig } from "next";

const headers = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Adres ekranu zespołu zawiera klucz, więc nie może wyciec w nagłówku Referer.
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// W trybie deweloperskim Next potrzebuje eval, więc politykę włączamy tylko w wersji produkcyjnej.
if (process.env.NODE_ENV === "production") headers.push({ key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" });

const config: NextConfig = {
  // Mały obraz Dockera zawiera tylko to, czego serwer potrzebuje (deploy/Dockerfile).
  ...(process.env.VAIRO_STANDALONE ? { output: "standalone" as const } : {}),
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers }],
};
export default config;
