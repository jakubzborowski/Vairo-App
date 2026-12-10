"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";

/** Druk przeglądarki = także „Zapisz jako PDF”. Okno druku jest potwierdzeniem. */
export function PrintButton() {
  const t = useT("pitch");
  return (
    <Button onClick={() => window.print()}>
      <Printer aria-hidden="true" />
      {t("print")}
    </Button>
  );
}
