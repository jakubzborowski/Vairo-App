/**
 * Marketplace „Zlecenia i usługi” — typy i stałe współdzielone przez serwer
 * i klienta. Słownik pojęć: GLOSSARY.md. Reguły: docs/marketplace.md.
 *
 * Kwoty są w groszach (integer), waluta tylko PLN.
 */

export const MARKET_CATEGORIES = [
  "web",
  "dev",
  "design",
  "marketing",
  "media",
  "legal",
  "pitch",
  "research",
] as const;
export type MarketCategory = (typeof MARKET_CATEGORIES)[number];

export type MarketListingKind = "job" | "service";
export type MarketListingStatus = "open" | "paused" | "closed" | "hidden";
export type MarketBudgetKind = "fixed" | "range" | "negotiable";

export type MarketOrderStatus =
  | "awaiting_payment"
  | "in_progress"
  | "delivered"
  | "disputed"
  | "completed"
  | "refunded"
  | "cancelled";

export type MarketOfferStatus = "pending" | "accepted" | "rejected" | "withdrawn";
export type MarketInquiryStatus = "pending" | "offered" | "declined" | "withdrawn";

export type MarketEventKind =
  | "paid"
  | "message"
  | "delivery"
  | "revision"
  | "accepted"
  | "auto_accepted"
  | "dispute_opened"
  | "resolution_scope"
  | "resolution_release"
  | "resolution_refund"
  | "cancel_requested"
  | "cancel_declined"
  | "cancelled"
  | "late_cancelled"
  | "payout_sent"
  | "refund_sent";

/** 'off' = marketplace nie istnieje; 'mock' = symulowane płatności; 'stripe'. */
export type MarketMode = "off" | "mock" | "stripe";

export type MarketSettings = {
  mode: MarketMode;
  commissionBps: number;
  feeEstimateBps: number;
  feeEstimateFixed: number;
  minAmount: number;
  maxAmount: number;
  autoAcceptDays: number;
  lateCancelDays: number;
  reviewDays: number;
};

/** Strona ogłoszenia, oferty albo zamówienia: osoba albo zespół. */
export type MarketParty = {
  profileId: string | null;
  startupId: string | null;
  name: string | null;
  avatarUrl: string | null;
  /** Etap zespołu — tylko za zgodą (`show_stage_publicly`). */
  stageKey: string | null;
};

export type MarketListing = {
  id: string;
  kind: MarketListingKind;
  authorId: string;
  startupId: string | null;
  title: string;
  description: string;
  category: MarketCategory;
  skills: string[];
  budgetKind: MarketBudgetKind | null;
  budgetMin: number | null;
  budgetMax: number | null;
  priceFrom: number | null;
  dueDate: string | null;
  deliveryDays: number | null;
  firstGig: boolean;
  portfolioLinks: string[];
  portfolioImages: string[];
  status: MarketListingStatus;
  expiresAt: string | null;
  createdAt: string;
  offerCount: number;
  ratingAvg: number | null;
  ratingCount: number;
  completedCount: number;
  party: MarketParty;
};

export type MarketOffer = {
  id: string;
  listingId: string;
  inquiryId: string | null;
  amount: number;
  days: number;
  message: string;
  status: MarketOfferStatus;
  createdAt: string;
  seller: MarketParty;
  buyer: MarketParty;
  /** Zamówienie czekające na płatność z tej oferty (przerwana płatność). */
  pendingOrderId: string | null;
};

export type MarketInquiry = {
  id: string;
  listingId: string;
  message: string;
  status: MarketInquiryStatus;
  declineReason: string | null;
  createdAt: string;
  buyer: MarketParty;
};

export type MarketFile = { path: string; name: string; size: number };

export type MarketEvent = {
  id: string;
  kind: MarketEventKind;
  actorId: string | null;
  actorName: string | null;
  actorAvatarUrl: string | null;
  body: string | null;
  links: string[];
  files: MarketFile[];
  createdAt: string;
};

export type MarketOrder = {
  id: string;
  offerId: string | null;
  listingId: string | null;
  listingKind: MarketListingKind;
  title: string;
  brief: string;
  offerMessage: string;
  buyer: MarketParty;
  seller: MarketParty;
  payoutProfileId: string | null;
  amount: number;
  days: number;
  commissionBps: number;
  feeAmount: number;
  status: MarketOrderStatus;
  paymentProvider: "mock" | "stripe";
  paidAt: string | null;
  dueAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  completionKind: "buyer" | "auto" | "moderator" | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  cancelRequestedBy: string | null;
  payoutStatus: "none" | "pending" | "paid" | "failed";
  payoutAmount: number | null;
  refundStatus: "none" | "pending" | "done" | "failed";
  createdAt: string;
};

export type MarketReview = {
  orderId: string;
  rating: number;
  body: string | null;
  createdAt: string;
  authorName: string | null;
  authorAvatarUrl: string | null;
};

/** Limity pól — te same co w ograniczeniach migracji 055. */
export const MARKET_LIMITS = {
  titleMin: 5,
  titleMax: 120,
  descriptionMin: 20,
  descriptionMax: 4000,
  messageMin: 20,
  messageMax: 2000,
  skillsMax: 10,
  portfolioMax: 5,
  deliveryFilesMax: 10,
  deliveryFileBytes: 25 * 1024 * 1024,
  portfolioImageBytes: 10 * 1024 * 1024,
  reasonMin: 20,
  revisionMin: 10,
  reviewMax: 1000,
} as const;

/** Statusy zamówienia, w których pieniądze są „w toku”. */
export const ACTIVE_ORDER_STATUSES: MarketOrderStatus[] = ["in_progress", "delivered", "disputed"];

export function zlotyToGrosze(value: string): number | null {
  const normalized = value.replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}
