/** Zgłoszenia (migracja 068). Stałe tutaj, bo plik "use server" eksportuje tylko funkcje. */
export const REPORT_TARGETS = ["listing", "offer", "role", "profile"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

export const REPORT_REASONS = ["spam", "scam", "unpaid_work", "abuse", "fake", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
