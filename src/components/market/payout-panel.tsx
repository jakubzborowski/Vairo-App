"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";
import { connectPayout, openStripeDashboard, refreshPayout, setTeamPayout } from "@/app/app/market/actions";
import type { MarketMode } from "@/types/market";

export type TeamPayoutRow = {
  id: string;
  name: string;
  payeeId: string | null;
  payeeName: string | null;
};

/**
 * Konto wypłat: „Gdzie mamy wysłać pieniądze?”. Osoba podpina własne
 * konto (Stripe Express; w trybie testowym — jednym kliknięciem), a zespół
 * wskazuje jedną osobę z gotowym kontem. Zespoły na wczesnym etapie zwykle
 * nie mają spółki (GLOSSARY.md, „Konto wypłat zespołu”).
 */
export function PayoutPanel({
  mode,
  ready,
  provider,
  teams,
  userId,
  next,
  stripeReturn,
}: {
  mode: MarketMode;
  ready: boolean;
  provider: "mock" | "stripe" | null;
  teams: TeamPayoutRow[];
  userId: string;
  next: string | null;
  stripeReturn: boolean;
}) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const checked = useRef(false);

  // Powrót ze Stripe: od razu odczyt stanu konta, nie czekamy na webhook.
  useEffect(() => {
    if (!stripeReturn || checked.current) return;
    checked.current = true;
    startTransition(async () => {
      const result = await refreshPayout();
      if (result.error === null && result.ready) {
        toast({ tone: "success", title: t("payout.connected") });
      } else if (result.error === null) {
        toast({ tone: "info", title: t("payout.pendingVerification") });
      }
      router.refresh();
    });
  }, [stripeReturn, router, t, toast]);

  const connect = () =>
    startTransition(async () => {
      const result = await connectPayout();
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      toast({ tone: "success", title: t("payout.connected") });
      router.refresh();
    });

  const dashboard = () =>
    startTransition(async () => {
      const result = await openStripeDashboard();
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      window.open(result.url, "_blank", "noopener");
    });

  const setMe = (teamId: string) =>
    startTransition(async () => {
      const result = await setTeamPayout(teamId, userId);
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      toast({ tone: "success", title: t("payout.teamSet") });
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          {ready ? (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[var(--success)]" aria-hidden="true" />
          ) : (
            <Wallet className="mt-0.5 size-5 shrink-0 text-[var(--text-subtle)]" aria-hidden="true" />
          )}
          <div>
            <h2 className="text-[15px] font-semibold text-white">
              {ready ? t("payout.readyTitle") : t("payout.title")}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-muted)]">
              {ready
                ? t("payout.readyBody")
                : mode === "mock"
                  ? t("payout.bodyMock")
                  : provider === "stripe"
                    ? t("payout.bodyContinue")
                    : t("payout.body")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!ready ? (
            <Button onClick={connect} loading={pending}>
              {mode === "mock" ? t("payout.connectMock") : provider === "stripe" ? t("payout.continue") : t("payout.connect")}
            </Button>
          ) : null}
          {ready && provider === "stripe" ? (
            <Button variant="secondary" onClick={dashboard} disabled={pending}>
              <ExternalLink />
              {t("payout.dashboard")}
            </Button>
          ) : null}
          {ready && next ? (
            <Button variant={ready && provider !== "stripe" ? "primary" : "secondary"} href={next}>
              {t("payout.back")}
            </Button>
          ) : null}
        </div>
        <p className="text-[12px] text-[var(--text-subtle)]">{t("payout.privacy")}</p>
      </Card>

      {teams.length > 0 ? (
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="inline-flex items-center gap-2 text-[15px] font-semibold text-white">
            <Users className="size-4 text-[var(--text-subtle)]" aria-hidden="true" />
            {t("payout.teamsTitle")}
          </h2>
          <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">{t("payout.teamsBody")}</p>
          <ul className="divide-y divide-white/[0.06]">
            {teams.map((team) => (
              <li key={team.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <span className="block text-[14px] font-medium text-white">{team.name}</span>
                  <span className="text-[12px] text-[var(--text-subtle)]">
                    {team.payeeId
                      ? t("payout.teamPayee", { name: team.payeeId === userId ? t("party.me") : (team.payeeName ?? "—") })
                      : t("payout.teamNone")}
                  </span>
                </span>
                {team.payeeId !== userId ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!ready || pending}
                    title={!ready ? t("payout.teamNeedsOwn") : undefined}
                    onClick={() => setMe(team.id)}
                  >
                    {t("payout.teamSetMe")}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
