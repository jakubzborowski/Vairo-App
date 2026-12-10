/**
 * Zgłoszenia (migracja 068). Stałe tutaj, bo plik "use server" eksportuje tylko funkcje.
 *
 * Z aplikacji zgłasza się już tylko rolę i profil. Ogłoszenia i oferty
 * w Marketplace mają własne zgłoszenia do Moderacji (`market_reports`, 070).
 * `content_reports` przyjmuje w bazie także `listing` / `offer` — to wiersze
 * z pierwszej wersji marketplace'u (055/064/068), które kolejka w Panelu
 * testowym wciąż musi umieć pokazać.
 */
export const REPORT_TARGETS = ["role", "profile"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];
export type QueueReportTarget = ReportTarget | "listing" | "offer";

export const REPORT_REASONS = ["spam", "scam", "unpaid_work", "abuse", "fake", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
