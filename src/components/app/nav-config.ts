import {
  Bell,
  Compass,
  Flag,
  CalendarDays,
  FileText,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  LifeBuoy,
  ListTodo,
  Mail,
  Presentation,
  MessageSquare,
  Settings,
  Store,
  Route,
  Globe,
  Trophy,
  UserRound,
  Users,
  UsersRound,
  Waypoints,
  type LucideIcon,
  Briefcase,
} from "lucide-react";
import type { MessageKey } from "@/i18n/messages";

/**
 * Jedno źródło prawdy dla nawigacji.
 *
 * **Zasada: w menu jest tylko to, co działa.** Nie ma pozycji wyszarzonych,
 * „wkrótce" ani prowadzących do ekranu z informacją, że czegoś jeszcze nie ma.
 * Człowiek, który pierwszy raz widzi tę aplikację, nie ma jak odróżnić
 * „nieaktywne, bo jeszcze nie powstało" od „nieaktywne, bo coś zrobiłem źle" —
 * a połowa wyszarzonego menu wygląda jak aplikacja, która się nie wczytała.
 *
 * Moduły Execution (Cele, Taski, Rozpiska) są w menu, gdy startup domknął
 * Preparation — `requiresExecution`. Wcześniej nie ma wyszarzonych pozycji.
 */
/** Klucz w słowniku `nav` — etykieta rysuje się w języku użytkownika. */
export type NavLabelKey = MessageKey<"nav">;

export type NavItem = {
  labelKey: NavLabelKey;
  /** Pozycja widoczna wyłącznie dla Foundera i Admina aktywnego teamu. */
  requiresManage?: boolean;
  href: string;
  icon: LucideIcon;
  badgeKey?: "messages" | "inbox" | "notifications" | "market";
  /** Pokazujemy po domknięciu Preparation. Wcześniej pozycji nie ma w menu. */
  requiresExecution?: boolean;
  /**
   * Marketplace (migracja 070): pozycja istnieje tylko, gdy tryb płatności
   * nie jest 'off' — bez płatności ogłoszenia byłyby tunelem do
   * zablokowanego przycisku (docs/adr/0001).
   */
  requiresMarket?: boolean;
};

export type NavGroup = {
  id: "team" | "work" | "social";
  labelKey: NavLabelKey;
  collapsible: boolean;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    // Cała grupa znika, gdy user nie należy do żadnego startupu — wtedy ma
    // wyłącznie warstwę Social i nie ma czego wyszarzać. Nagłówek nosi nazwę
    // startupu (app-shell), nie słowo „team".
    id: "team",
    labelKey: "group.team",
    collapsible: false,
    items: [
      { labelKey: "start", href: "/app", icon: LayoutDashboard },
      { labelKey: "stage", href: "/app/stage", icon: Route },
      // Persony klientów (migracja 056) — założenia zespołu o tym, dla kogo
      // budują. Obok etapu, bo karty powstają razem z odpowiedziami w Idei.
      { labelKey: "personas", href: "/app/personas", icon: UsersRound },
      { labelKey: "pitch", href: "/app/pitch", icon: Presentation },
      { labelKey: "team", href: "/app/team", icon: Users },
      // Profil publiczny teamu był dostępny wyłącznie przez przycisk
      // w nagłówku strony Team — czyli trzy kliknięcia do rzeczy, którą
      // widzą obcy i którą najczęściej się poprawia. Teraz stoi w menu,
      // ale tylko dla Foundera i Admina: dla Członka strona i tak
      // przekierowuje, a pozycja prowadząca pod zamknięte drzwi jest gorsza
      // niż jej brak.
      {
        labelKey: "teamProfile",
        href: "/app/team/profile",
        icon: Globe,
        requiresManage: true,
      },
    ],
  },
  {
    // Narzędzia, w których zespół pracuje na co dzień. Osobna grupa, bo to
    // inny rodzaj miejsca niż „gdzie jesteśmy" (Start, Etap, Team): tu się
    // wraca kilka razy dziennie, więc pozycje nie mogą ginąć w jednej
    // długiej liście dziesięciu wierszy.
    id: "work",
    labelKey: "group.work",
    collapsible: false,
    items: [
      { labelKey: "goals", href: "/app/goals", icon: Flag, requiresExecution: true },
      { labelKey: "tasks", href: "/app/tasks", icon: ListTodo, requiresExecution: true },
      { labelKey: "workflows", href: "/app/workflows", icon: Waypoints, requiresExecution: true },
      { labelKey: "calendar", href: "/app/calendar", icon: CalendarDays, requiresExecution: true },
      { labelKey: "docs", href: "/app/docs", icon: FileText },
      { labelKey: "files", href: "/app/files", icon: FolderOpen },
    ],
  },
  {
    id: "social",
    labelKey: "group.social",
    collapsible: true,
    items: [
      // DWA wejścia, nie jedno — i dwa PRAWDZIWE adresy, nie jeden z zakładką.
      //
      // „Odkrywaj" było jedną pozycją z zakładkami w środku, więc decyzję
      // „szukam projektu czy szukam ludzi" podejmowało się dopiero PO wejściu
      // — a to jest najważniejsze rozwidlenie w całej warstwie Social i jedyne
      // pytanie, na które trzeba odpowiedzieć, zanim cokolwiek się zobaczy.
      //
      // Pierwsza wersja rozdzielenia trzymała obie talie pod jednym
      // `pathname` z `?tab=`. To się nie broniło: goły adres musiał zgadywać,
      // którą talię pokazać, więc ten sam link otwierał u dwóch osób dwie
      // różne rzeczy. Zakładka opisuje stan, a to są miejsca.
      {
        labelKey: "findProject",
        href: "/app/social/teams",
        icon: Compass,
      },
      {
        // Tablica ról (067): wszystkie otwarte role w jednym miejscu, trzy
        // widoki do wyboru. Obok „Szukam projektu”, bo to ta sama potrzeba
        // od strony konkretnej pracy zamiast całego zespołu.
        labelKey: "roles",
        href: "/app/social/roles",
        icon: Briefcase,
      },
      {
        labelKey: "findPeople",
        href: "/app/social/people",
        icon: Users,
      },
      {
        // Płatna, zamknięta praca — osobno od Odkrywaj, które służy do
        // dołączania do zespołu (GLOSSARY.md, „Granica z Odkrywaj”).
        labelKey: "market",
        href: "/app/market",
        icon: Store,
        badgeKey: "market",
        requiresMarket: true,
      },
      {
        labelKey: "messages",
        href: "/app/social/messages",
        icon: MessageSquare,
        badgeKey: "messages",
      },
      {
        // Jedna skrzynka na wszystko, co czeka na decyzję: zaczepki od ludzi
        // i sprawy członkostwa w teamie. Dwa osobne wejścia z osobnymi
        // licznikami brzmiały dla nowej osoby tak samo.
        labelKey: "invites",
        href: "/app/social/invites",
        icon: Mail,
        badgeKey: "inbox",
      },
      {
        labelKey: "myPublicProfile",
        href: "/app/social/me",
        icon: UserRound,
      },
    ],
  },
];

/**
 * Adresy ze stopki menu. Same pozycje nie są już listą — dzwonek stoi obok
 * osoby, reszta w jej menu ⋮ — ale muszą być tu, żeby `isActivePath` znał
 * wszystkie miejsca w aplikacji.
 */
export const footerNav: NavItem[] = [
  { labelKey: "score", href: "/app/score", icon: Trophy },
  {
    labelKey: "notifications",
    href: "/app/notifications",
    icon: Bell,
    badgeKey: "notifications",
  },
  { labelKey: "program", href: "/app/program", icon: HelpCircle },
  { labelKey: "help", href: "/app/help", icon: LifeBuoy },
  { labelKey: "settings", href: "/app/settings/profile", icon: Settings },
];

/**
 * Wszystkie adresy z menu — potrzebne, żeby rozstrzygnąć, która pozycja jest
 * „dokładniejsza" dla bieżącej ścieżki. Liczone raz, przy pierwszym użyciu.
 */
let cachedHrefs: string[] | null = null;
function allNavHrefs() {
  if (!cachedHrefs) {
    cachedHrefs = [
      ...navGroups.flatMap((group) => group.items.map((item) => item.href)),
      ...footerNav.map((item) => item.href),
    ];
  }
  return cachedHrefs;
}

export function isActivePath(pathname: string, href: string) {
  const base = href.split("?")[0];

  if (base === "/app") return pathname === "/app";

  const pathMatches = pathname === base || pathname.startsWith(`${base}/`);
  if (!pathMatches) return false;

  // Wygrywa DOKŁADNIEJSZE dopasowanie.
  //
  // „Team" (`/app/team`) i „Profil publiczny" (`/app/team/profile`) różnią się
  // tylko segmentem, więc prefiksowe dopasowanie zapalało obie naraz — menu
  // pokazywało dwie aktywne pozycje i nie dało się poznać, gdzie się jest.
  // Jeśli istnieje inna pozycja, której adres jest dłuższy i też pasuje do
  // bieżącej ścieżki, to ona jest tą aktywną.
  const moreSpecific = allNavHrefs().some((other) => {
    const otherBase = other.split("?")[0];
    if (otherBase.length <= base.length) return false;
    return pathname === otherBase || pathname.startsWith(`${otherBase}/`);
  });
  if (moreSpecific) return false;

  return true;
}
