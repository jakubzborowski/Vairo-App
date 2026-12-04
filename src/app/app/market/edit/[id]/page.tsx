import { notFound } from "next/navigation";
import { ListingWizard } from "@/components/market/listing-wizard";
import { getT } from "@/i18n/server";
import { getMarketContext } from "@/lib/market/context";
import { getListing } from "@/lib/market/data";
import { loadPayoutReadiness } from "@/lib/market/wizard-data";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("detail.edit") };
}

/** Edycja ogłoszenia — ten sam kreator, bez kroku „w czyim imieniu”. */
export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getMarketContext();
  const listing = await getListing(ctx.supabase, id);
  if (!listing || listing.status === "hidden") notFound();
  const canAct = listing.startupId
    ? ctx.manageableTeamIds.includes(listing.startupId)
    : listing.authorId === ctx.user.id;
  if (!canAct) notFound();

  const readiness = await loadPayoutReadiness(ctx.supabase, ctx.user.id, ctx.teams);
  return (
    <div className="page py-4">
      <ListingWizard
        kind={listing.kind}
        teams={readiness.teams}
        personPayoutReady={readiness.person.ready}
        userId={ctx.user.id}
        userName={listing.party.name ?? ""}
        userAvatarUrl={listing.party.avatarUrl}
        settings={ctx.status.settings}
        initial={listing}
      />
    </div>
  );
}
