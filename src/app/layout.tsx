import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-700.css";
import "@fontsource/atkinson-hyperlegible/latin-ext-400.css";
import "@fontsource/atkinson-hyperlegible/latin-ext-700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Vairo dla szkół", template: "%s | Vairo dla szkół" },
  description: "Gra na 12 lekcji: zespoły znajdują prawdziwy problem, sprawdzają go i prowadzą własną firmę.",
};
export const viewport: Viewport = { themeColor: "#eff3fb" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body>
        <a href="#tresc" className="btn sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50">Przejdź do treści</a>
        {children}
      </body>
    </html>
  );
}
