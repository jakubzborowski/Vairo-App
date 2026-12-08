import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { LOCALE_COOKIE, isLocale, negotiateLocale } from "@/i18n/config";
import { isStatsHost } from "@/lib/metrics";

/**
 * Subdomena wyników (stats.…, 069): ten sam projekt, ale widać tylko panel
 * i logowanie. „/” → /stats, inne strony aplikacji → przekierowanie na „/”.
 * Ciasteczka sesji są per host, więc tam loguje się osobno.
 */
const STATS_ALLOWED = ["/stats", "/login", "/register", "/auth/"];

function statsRouting(request: NextRequest, session: NextResponse): NextResponse | null {
  if (!isStatsHost(request.headers.get("host"))) return null;
  const path = request.nextUrl.pathname;
  const withCookies = (response: NextResponse) => {
    session.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
    return response;
  };
  if (path === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/stats";
    return withCookies(NextResponse.rewrite(url));
  }
  if (!STATS_ALLOWED.some((prefix) => path === prefix || path.startsWith(prefix))) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return withCookies(NextResponse.redirect(url));
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const response = await updateSession(request);
  // Przekierowanie z bramki sesji (np. na /register) ma pierwszeństwo.
  const statsResponse = response.status >= 300 && response.status < 400 ? null : statsRouting(request, response);
  if (statsResponse) return statsResponse;

  // Pierwsze wejście: język z przeglądarki zapamiętany w ciasteczku, żeby
  // każda kolejna strona (i przekierowanie) mówiła tym samym językiem.
  // Wybór z Ustawień albo z profilu nadpisuje to ciasteczko — tu go nie ruszamy.
  if (!isLocale(request.cookies.get(LOCALE_COOKIE)?.value)) {
    response.cookies.set(LOCALE_COOKIE, negotiateLocale(request.headers.get("accept-language")), {
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return response;
}

export default proxy;

export const config = {
  matcher: [
    /*
     * Auth refresh + route gates. Exclude Next internals, static files i /ingest
     * (proxy do PostHog — nie ma tam sesji do odświeżania).
     */
    "/((?!_next/static|_next/image|favicon.ico|brand/|ingest(?:/|$)|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)",
  ],
};
