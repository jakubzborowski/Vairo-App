import { notFound, redirect } from "next/navigation";
import { getMarketContext } from "@/lib/market/context";
import { getListing } from "@/lib/market/data";

/** Adres ogłoszenia bez rodzaju (moderacja, powiadomienia) → właściwa strona. */
export default async function ListingRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getMarketContext();
  const listing = await getListing(ctx.supabase, id);
  if (!listing) notFound();
  redirect(`/app/market/${listing.kind === "job" ? "jobs" : "services"}/${listing.id}`);
}
