import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ModuleHeader } from "@/components/ui/module-header";
import { PayoutPanel, type TeamPayoutRow } from "@/components/market/payout-panel";
import { getT } from "@/i18n/server";
import { getMarketContext } from "@/lib/market/context";
import { getPayoutState, getTeamPayouts } from "@/lib/market/data";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("payout.title") };
}

/** Bezpieczny powrót: tylko adresy wewnątrz /app/market. */
function safeNext(value: string | undefined) {
  return value && /^\/app\/market\/[\w/-]*$/.test(value) ? value : null;
}

export default async function PayoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; stripe?: string }>;
}) {
  const query = await searchParams;
  const ctx = await getMarketContext();
  const t = await getT("market");
  const manageable = ctx.teams.filter((team) => team.canAct);
  const [state, payees] = await Promise.all([
    getPayoutState(ctx.supabase, ctx.user.id),
    getTeamPayouts(ctx.supabase, manageable.map((team) => team.id)),
  ]);

  // Odbiorca wypłat zespołu jest z tego samego zespołu, więc jego imię
  // z konta jest widoczne (RLS na profiles wpuszcza kolegów z zespołu).
  const payeeIds = [...new Set(payees.values())];
  const { data: names } = payeeIds.length
    ? await ctx.supabase.from("profiles").select("id, full_name").in("id", payeeIds)
    : { data: [] };
  const nameOf = new Map(((names ?? []) as { id: string; full_name: string | null }[]).map((row) => [row.id, row.full_name]));

  const teams: TeamPayoutRow[] = manageable.map((team) => {
    const payeeId = payees.get(team.id) ?? null;
    return { id: team.id, name: team.name, payeeId, payeeName: payeeId ? (nameOf.get(payeeId) ?? null) : null };
  });

  return (
    <div className="page flex flex-col gap-6">
      <Link
        href="/app/market/mine"
        className="inline-flex items-center gap-1.5 self-start rounded-md text-[13px] text-[var(--text-subtle)] hover:text-white"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("tabs.mine")}
      </Link>
      <ModuleHeader title={t("payout.pageTitle")} subtitle={t("payout.pageSubtitle")} />
      <PayoutPanel
        mode={ctx.status.mode}
        ready={state.ready}
        provider={state.provider}
        teams={teams}
        userId={ctx.user.id}
        next={safeNext(query.next)}
        stripeReturn={query.stripe === "return"}
      />
    </div>
  );
}
