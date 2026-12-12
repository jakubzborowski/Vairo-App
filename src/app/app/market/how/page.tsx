import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HowDetails, HowSteps } from "@/components/market/how-it-works";
import { ModuleHeader } from "@/components/ui/module-header";
import { getT } from "@/i18n/server";
import { getMarketContext } from "@/lib/market/context";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("how.title") };
}

/** „Jak to działa” — płatność chroniona, poprawki, spór, podatki. */
export default async function MarketHowPage() {
  const ctx = await getMarketContext();
  const t = await getT("market");
  return (
    <div className="page-wide flex flex-col gap-6">
      <Link
        href="/app/market/jobs"
        className="inline-flex items-center gap-1.5 self-start rounded-md text-[13px] text-[var(--text-subtle)] hover:text-white"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("title")}
      </Link>
      <ModuleHeader title={t("how.title")} subtitle={t("how.subtitle")} />
      <HowSteps commissionBps={ctx.status.settings.commissionBps} />
      <HowDetails
        autoAcceptDays={ctx.status.settings.autoAcceptDays}
        lateCancelDays={ctx.status.settings.lateCancelDays}
      />
    </div>
  );
}
