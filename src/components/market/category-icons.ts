import {
  AppWindow,
  Camera,
  Code,
  LayoutGrid,
  Megaphone,
  Palette,
  Scale,
  Search,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { MarketCategory } from "@/types/market";

/**
 * Ikony kategorii. Osobny moduł bez "use client": czytają go i strony
 * serwerowe, a obiekt z modułu klienckiego dotarłby do nich jako
 * referencja kliencka, nie jako mapa.
 */
export const CATEGORY_ICONS: Record<MarketCategory | "all", LucideIcon> = {
  all: LayoutGrid,
  web: AppWindow,
  dev: Code,
  design: Palette,
  marketing: Megaphone,
  media: Camera,
  legal: Scale,
  pitch: TrendingUp,
  research: Search,
};
