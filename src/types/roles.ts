/**
 * Tablica ról (migracja 067). Stałe tutaj, bo korzystają z nich i akcje
 * serwerowe, i ekrany.
 */

export const ROLE_AREAS = ["tech", "design", "marketing", "sales", "product", "other"] as const;
export type RoleArea = (typeof ROLE_AREAS)[number];

export function isRoleArea(value: unknown): value is RoleArea {
  return typeof value === "string" && (ROLE_AREAS as readonly string[]).includes(value);
}

/** Trzy widoki tych samych danych — wybiera użytkownik, wybór zostaje w przeglądarce. */
export const ROLE_BOARD_VIEWS = ["list", "shelves", "deck"] as const;
export type RoleBoardView = (typeof ROLE_BOARD_VIEWS)[number];

/**
 * Wybór widoku trzymamy w ciasteczku, nie w localStorage: serwer czyta go od
 * razu, więc strona od pierwszej klatki pokazuje wybrany widok (bez mignięcia
 * Listy i bez setState w useEffect).
 */
export const ROLE_VIEW_COOKIE = "vairo_role_view";

export function isRoleBoardView(value: unknown): value is RoleBoardView {
  return typeof value === "string" && (ROLE_BOARD_VIEWS as readonly string[]).includes(value);
}

export const ROLE_LIMITS = {
  trialMax: 600,
  trialHoursMax: 40,
  unpaidTrialHoursMax: 4,
  whyMax: 600,
  /** Tyle najnowszych ról ładuje tablica; „Pokaż kolejne” odsłania po 30. */
  boardMax: 300,
  pageSize: 30,
} as const;

export type BoardRole = {
  id: string;
  startupId: string;
  title: string;
  description: string | null;
  weeklyHours: number | null;
  area: RoleArea | null;
  trialTask: string | null;
  trialHours: number | null;
  /** 068: zadanie próbne domyślnie płatne; bezpłatne najwyżej 4 h. */
  trialPaid: boolean;
  createdAt: string;
  startupName: string;
  startupLogoUrl: string | null;
  /** Tylko za zgodą Foundera (`show_stage_publicly`). */
  stageLabel: string | null;
  skills: { id: string; label: string }[];
};

export type RoleMark = "saved" | "skipped";
export type ApplicationStatus = "pending" | "accepted" | "declined" | "withdrawn";
