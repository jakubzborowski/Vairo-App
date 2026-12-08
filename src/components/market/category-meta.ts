import {
  Camera,
  Code,
  FlaskConical,
  GraduationCap,
  Megaphone,
  MonitorSmartphone,
  Palette,
  Scale,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "@/i18n/messages";
import type { Translate } from "@/i18n/translator";
import type { MarketCategory } from "@/types/market";

/** Ikona kategorii — jedno źródło dla listy, karty i kreatora. */
export const CATEGORY_ICON: Record<MarketCategory, LucideIcon> = {
  web_apps: MonitorSmartphone,
  dev_it: Code,
  design: Palette,
  marketing: Megaphone,
  multimedia: Camera,
  legal_finance: Scale,
  pitch_fundraising: TrendingUp,
  research: FlaskConical,
  students: GraduationCap,
};

/** Budżet jednym zdaniem: „Do negocjacji”, „1 000–1 500 zł”, „od 800 zł”. */
export function formatBudget(
  t: Translate<MessageKey<"market">>,
  numberFormat: Intl.NumberFormat,
  budget: { budgetMin: number | null; budgetMax: number | null; budgetNegotiable: boolean; isUnpaid?: boolean }
) {
  if (budget.isUnpaid) return t("budget.unpaid");
  if (budget.budgetNegotiable || budget.budgetMin === null) return t("budget.negotiable");
  const min = numberFormat.format(budget.budgetMin);
  if (budget.budgetMax === null) return t("budget.from", { min });
  if (budget.budgetMax === budget.budgetMin) return t("budget.exact", { min });
  return t("budget.range", { min, max: numberFormat.format(budget.budgetMax) });
}
