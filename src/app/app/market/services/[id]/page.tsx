import { ListingDetailScreen } from "@/components/market/listing-detail-screen";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("meta.services") };
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListingDetailScreen kind="service" id={id} />;
}
