import { notFound } from "next/navigation";
import { ListingWizard } from "@/components/market/listing-wizard";
import { getT } from "@/i18n/server";
import { getMarketContext } from "@/lib/market/context";
import { loadPayoutReadiness } from "@/lib/market/wizard-data";

export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }) {
  const t = await getT("market");
  const { kind } = await params;
  return { title: kind === "service" ? t("add.service") : t("add.job") };
}

export default async function NewListingPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (kind !== "job" && kind !== "service") notFound();
  const ctx = await getMarketContext();
  const [readiness, { data: profile }] = await Promise.all([
    loadPayoutReadiness(ctx.supabase, ctx.user.id, ctx.teams),
    ctx.supabase.from("profiles").select("full_name, public_name, avatar_url").eq("id", ctx.user.id).maybeSingle(),
  ]);
  const row = profile as { full_name: string | null; public_name: string | null; avatar_url: string | null } | null;

  return (
    <div className="page py-4">
      <ListingWizard
        kind={kind}
        teams={readiness.teams}
        personPayoutReady={readiness.person.ready}
        userId={ctx.user.id}
        userName={row?.public_name?.trim() || row?.full_name?.trim() || ""}
        userAvatarUrl={row?.avatar_url ?? null}
        settings={ctx.status.settings}
      />
    </div>
  );
}
