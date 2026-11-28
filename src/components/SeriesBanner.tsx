import { Trophy } from 'lucide-react';
import { useSettings } from '../store/settings';
import { seriesWinsNeeded, type SeriesInfo } from '../logic/series';

interface Props {
  series: SeriesInfo;
  tally: number[];
  labels: string[];
  winner: number | null;
  /** Optional second line under each side's label (e.g. the players of a team) */
  subLabels?: string[];
}

/** Series scoreboard: each side's wins as a big number plus pips toward the wins needed. */
export function SeriesBanner({ series, tally, labels, winner, subLabels }: Props) {
  const en = useSettings().language === 'en';
  const need = seriesWinsNeeded(series.bestOf);
  const lead = tally.length === 2 ? (tally[0] > tally[1] ? 0 : tally[1] > tally[0] ? 1 : -1) : -1;

  const side = (i: number) => {
    const wins = tally[i] ?? 0;
    const won = winner === i;
    const leading = lead === i;
    return (
      <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
        <div className="flex max-w-full items-center gap-1 truncate text-[11px] font-extrabold text-slate-600 dark:text-slate-300">
          {won && <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-500" />}
          <span className="truncate">{labels[i]}</span>
        </div>
        {subLabels?.[i] && (
          <div className="-mt-1 max-w-full truncate text-[10px] font-semibold text-slate-400 dark:text-slate-500">{subLabels[i]}</div>
        )}
        <div
          dir="ltr"
          className={
            'text-4xl font-black leading-none tabular-nums transition ' +
            (won
              ? 'text-amber-500 drop-shadow-[0_0_14px_rgba(245,158,11,0.45)]'
              : leading
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-400 dark:text-slate-500')
          }
        >
          {wins}
        </div>
        <div dir="ltr" className="flex items-center gap-1.5">
          {Array.from({ length: need }, (_, k) => (
            <span
              key={k}
              className={
                'h-2 w-5 rounded-full transition ' +
                (k < wins
                  ? won
                    ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
                    : 'bg-[rgb(var(--accent))]'
                  : 'bg-black/[0.08] dark:bg-white/[0.08]')
              }
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="relative mb-3 overflow-hidden rounded-3xl border border-amber-500/20 bg-gradient-to-b from-amber-500/[0.07] via-white/80 to-white/80 px-3 pb-3.5 pt-3 shadow-sm dark:from-amber-500/[0.10] dark:via-white/[0.02] dark:to-white/[0.02]">
      <div className="pointer-events-none absolute -top-10 left-1/2 h-24 w-48 -translate-x-1/2 rounded-full bg-amber-400/10 blur-2xl" />
      <div className="relative mb-2.5 flex items-center justify-center gap-2">
        <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-amber-600 dark:text-amber-400">
          {en ? `BEST OF ${series.bestOf}` : `بارتي · أفضل ${series.bestOf}`}
        </span>
        <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
          {en ? `Game ${series.game}` : `اللعبة ${series.game}`}
        </span>
      </div>
      {labels.length === 2 ? (
        <div className="relative flex items-center gap-2">
          {side(0)}
          <div className="flex shrink-0 flex-col items-center">
            <span className="text-[10px] font-black tracking-[0.2em] text-slate-300 dark:text-slate-600">VS</span>
          </div>
          {side(1)}
        </div>
      ) : (
        <div className="relative flex items-start justify-around gap-2">{labels.map((_, i) => side(i))}</div>
      )}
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
