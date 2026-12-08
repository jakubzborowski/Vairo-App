import { redirect } from "next/navigation";

/**
 * „Dodaj zlecenie” z treści etapu Preparation (migracja 061) prowadzi tutaj
 * — od pierwszej wersji marketplace'u. Kreator zlecenia jest pod `/new/job`.
 */
export default function NewListingRedirect() {
  redirect("/app/market/new/job");
}
