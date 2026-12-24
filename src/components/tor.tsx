import type { TeamView } from "@/lib/gra";

export const COLORS = ["#c9480a", "#1f5fbf", "#12684b", "#8b2f8f", "#7a4a00", "#0b6f80", "#b0271d", "#4b3fb5", "#5b6300", "#a8215f", "#3d4b66", "#6a3b1d"];

/** Pionek: kolor i pierwsza litera, żeby nie polegać na samym kolorze. */
export function Pionek({ name, color, size = 40 }: { name: string; color: number; size?: number }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 40 48" aria-hidden="true" className="shrink-0">
      <path d="M20 2a13 13 0 0 1 8.5 22.8L33 40H7l4.500-15.200A13 13 0 0 1 20 2Z" fill={COLORS[color % COLORS.length]} stroke="#fff" strokeWidth="2" />
      <rect x="4" y="39" width="32" height="7" rx="3" fill={COLORS[color % COLORS.length]} stroke="#fff" strokeWidth="2" />
      <text x="20" y="21" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="var(--font-head)">{[...name][0]?.toUpperCase()}</text>
    </svg>
  );
}

/** Tor na kratce: pionki idą od 0 do 100 punktów. */
export function Tor({ teams, big, showPoints }: { teams: TeamView[]; big?: boolean; showPoints: boolean }) {
  const sorted = showPoints ? [...teams].sort((a, b) => a.rank - b.rank || a.id - b.id) : teams;
  const size = big ? 40 : 30;
  return (
    <div className="kratka overflow-hidden rounded-[14px] border-2 border-ink">
      <ol>
        {sorted.map((t) => (
          <li key={t.id} className="grid grid-cols-[minmax(6.5rem,24%)_1fr] border-b border-line last:border-0">
            <p className={`flex min-w-0 items-center gap-2 border-r-2 border-ink bg-white px-3 font-bold ${big ? "text-xl" : ""}`}>
              {showPoints && <span className="num w-6 shrink-0 text-soft">{t.rank}.</span>}
              <span className="min-w-0 break-words leading-tight">{t.name}</span>
            </p>
            <div className="relative" style={{ height: size * 1.2 + 14 }}>
              <div className="pawn-move absolute bottom-1.5" style={{ left: `calc((100% - ${size + 62}px) * ${showPoints ? t.total / 100 : 0})` }}>
                <div className="flex items-center gap-1.5">
                  <Pionek name={t.name} color={t.color} size={size} />
                  {showPoints && <span className="num rounded bg-white px-1.5 text-sm font-bold">{t.total} pkt</span>}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
