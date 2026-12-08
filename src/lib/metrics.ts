import type { SupabaseClient } from "@supabase/supabase-js";

/** Kształt odpowiedzi metrics_overview() (069). Same agregaty, bez danych osobowych. */
export type MetricsOverview = {
  generated_at: string;
  totals: { accounts: number; onboarded: number; startups: number; active_7d: number; active_30d: number };
  paths: Record<string, number>;
  /** konta → onboarding → w zespole → pierwsza odpowiedź → zespół z zamkniętą Ideą */
  funnel: number[];
  weekly: { week: string; new_accounts: number; onboarded: number; active: number }[];
  retention: { week: string; size: number; w1: number; w2: number; w4: number }[];
  stages: { key: string; started: number; completed: number }[];
  social: {
    public_profiles: number;
    public_startups: number;
    open_roles: number;
    applications: number;
    applications_accepted: number;
    contacts: number;
    contacts_accepted: number;
    messages_7d: number;
  };
  market: {
    listings: number;
    open: number;
    in_work: number;
    completed: number;
    unpaid: number;
    offers: number;
    reviews: number;
    avg_rating: number | null;
    reports_open: number;
  };
  tools: { personas: number; simulations: number };
};

export async function loadMetrics(
  supabase: SupabaseClient
): Promise<{ data: MetricsOverview | null; denied: boolean; error: string | null }> {
  const { data, error } = await supabase.rpc("metrics_overview");
  if (error) {
    return { data: null, denied: error.message.includes("not_allowed"), error: error.message };
  }
  return { data: data as MetricsOverview, denied: false, error: null };
}

/** Czy żądanie przyszło na subdomenę wyników (stats.…). */
export function isStatsHost(host: string | null | undefined) {
  return Boolean(host && host.toLowerCase().startsWith("stats."));
}
