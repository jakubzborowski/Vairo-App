import { redirect } from "next/navigation";

/** „Zlecenia i usługi” w menu prowadzi tutaj — domyślnie lista zleceń. */
export default function MarketIndex() {
  redirect("/app/market/jobs");
}
