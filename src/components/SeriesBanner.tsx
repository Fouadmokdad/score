import { Trophy } from 'lucide-react';
import { useSettings } from '../store/settings';
import type { SeriesInfo } from '../logic/series';

interface Props {
  series: SeriesInfo;
  tally: number[];
  labels: string[];
  winner: number | null;
}

/** Series header: "Game 2 · Best of 3" with each side's win count. */
export function SeriesBanner({ series, tally, labels, winner }: Props) {
  const en = useSettings().language === 'en';
  return (
    <div className="mb-3 rounded-2xl border border-black/[0.05] bg-white/80 px-4 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
      <div className="mb-1.5 text-xs font-extrabold text-slate-500 dark:text-slate-400">
        {en ? `Game ${series.game} · Best of ${series.bestOf}` : `اللعبة ${series.game} · أفضل ${series.bestOf}`}
      </div>
      <div dir="ltr" className="flex items-start justify-around gap-2">
        {labels.map((label, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center">
            <div className="flex items-center gap-1 text-xl font-black tabular-nums text-slate-800 dark:text-white">
              {winner === i && <Trophy className="h-4 w-4 text-amber-500" />}
              {tally[i] ?? 0}
            </div>
            <div className="w-full truncate text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Shown inside the winner card once a side has taken the series. */
export function SeriesResult({ winner, labels }: { winner: number | null; labels: string[] }) {
  const en = useSettings().language === 'en';
  if (winner === null) return null;
  return (
    <div className="mt-2 flex items-center justify-center gap-1.5 text-sm font-black text-amber-500">
      <Trophy className="h-4 w-4" />
      {en ? `Series won by ${labels[winner]}` : `فاز بالبارتي: ${labels[winner]}`}
    </div>
  );
}
