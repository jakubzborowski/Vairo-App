import { ListingsScreen } from "@/components/market/listings-screen";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("meta.services") };
}

export default async function MarketServicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <ListingsScreen kind="service" searchParams={await searchParams} />;
}
