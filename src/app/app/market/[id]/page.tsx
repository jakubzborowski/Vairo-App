import { notFound, redirect } from "next/navigation";
import { isUuid } from "@/lib/market/data";

/**
 * `/app/market/<id>` — adres zlecenia z pierwszej wersji marketplace'u
 * (kolejka zgłoszeń w Panelu testowym, stare linki). Statyczne segmenty
 * (`jobs`, `mine`, …) mają pierwszeństwo, więc tu trafia tylko identyfikator.
 */
export default async function LegacyListingRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  redirect(`/app/market/listing/${id}`);
}
