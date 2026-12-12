"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import type { MarketInquiry, MarketListing, MarketOffer, MarketSettings } from "@/types/market";
import {
  InquiryForm,
  MyInquiry,
  MyOffer,
  OfferForm,
  OfferRow,
  ReportButton,
  type ActingSide,
} from "./offer-components";

/**
 * Prawa kolumna ogłoszenia dla kogoś z zewnątrz: jedna akcja główna
 * („Złóż ofertę” albo „Zapytaj o wycenę”), a gdy już coś wysłano — jej
 * stan. Oferta w odpowiedzi na zapytanie czeka tu na przyjęcie.
 */
export function ListingSidePanel({
  listing,
  sides,
  settings,
  myOffers,
  myInquiries,
  offersToMe,
  blockedReason,
}: {
  listing: MarketListing;
  sides: ActingSide[];
  settings: MarketSettings;
  myOffers: MarketOffer[];
  myInquiries: MarketInquiry[];
  offersToMe: MarketOffer[];
  blockedReason: string | null;
}) {
  const t = useT("market");
  const [open, setOpen] = useState(false);
  const pendingOffer = myOffers.find((offer) => offer.status === "pending");
  const pendingInquiry = myInquiries.find((inquiry) => inquiry.status === "pending");
  const openListing = listing.status === "open";

  return (
    <div className="flex flex-col gap-4">
      {offersToMe.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
            {t("detail.offersForYou")}
          </h2>
          <ul className="flex flex-col gap-3">
            {offersToMe.map((offer) => (
              <OfferRow key={offer.id} offer={offer} canAct mode={settings.mode} commissionBps={settings.commissionBps} />
            ))}
          </ul>
        </section>
      ) : null}

      {listing.kind === "job" ? (
        pendingOffer ? (
          <MyOffer offer={pendingOffer} />
        ) : blockedReason ? (
          <p className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4 text-[13px] text-[var(--text-muted)]">{blockedReason}</p>
        ) : openListing ? (
          <Button block onClick={() => setOpen(true)}>
            {t("detail.makeOffer")}
          </Button>
        ) : (
          <p className="text-[13px] text-[var(--text-subtle)]">{t("detail.closed")}</p>
        )
      ) : pendingInquiry ? (
        <MyInquiry inquiry={pendingInquiry} />
      ) : blockedReason ? (
        <p className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4 text-[13px] text-[var(--text-muted)]">{blockedReason}</p>
      ) : openListing ? (
        <Button block onClick={() => setOpen(true)}>
          {t("detail.askQuote")}
        </Button>
      ) : (
        <p className="text-[13px] text-[var(--text-subtle)]">{t("detail.paused")}</p>
      )}

      {myInquiries
        .filter((inquiry) => inquiry.status !== "pending" && inquiry.status !== "withdrawn")
        .slice(0, 1)
        .map((inquiry) => (
          <MyInquiry key={inquiry.id} inquiry={inquiry} />
        ))}

      {/* Jedno zdanie o pieniądzach przy decyzji — to pierwsze pytanie obcej
          osoby („a jak mi nie zapłacą?” / „a jak nie zrobią?”). */}
      <p className="text-[12px] leading-relaxed text-[var(--text-subtle)]">
        {listing.kind === "service"
          ? t("detail.buyerReassure")
          : listing.isUnpaid
            ? t("detail.unpaidReassure")
            : t("detail.sellerReassure")}
      </p>
      {listing.kind === "job" ? (
        <p className="tabular text-[12px] text-[var(--text-subtle)]">{t("card.offers", { count: listing.offerCount })}</p>
      ) : null}

      <ReportButton listingId={listing.id} />

      {open && listing.kind === "job" ? (
        <OfferForm listing={listing} sides={sides} settings={settings} onClose={() => setOpen(false)} />
      ) : null}
      {open && listing.kind === "service" ? (
        <InquiryForm listing={listing} sides={sides} onClose={() => setOpen(false)} />
      ) : null}
    </div>
  );
}
