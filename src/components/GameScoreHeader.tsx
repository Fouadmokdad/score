import type { Match } from '../types';
import { computeTotals } from '../store/matches';
import { PlayerAvatar } from './PlayerAvatar';
import { CountUp } from './CountUp';

export function GameScoreHeader({
  match,
  totals: totalsOverride,
  labels: labelsOverride,
  avatarGroups,
}: {
  match: Match;
  totals?: number[];
  labels?: string[];
  avatarGroups?: string[][];
}) {
  const totals = totalsOverride ?? computeTotals(match);
  const labels = labelsOverride ?? match.players;

  return (
    <div className="card mb-3">
      <div className="flex items-center justify-between gap-2">
        {labels.map((player, i) => {
          const score = totals[i] ?? 0;
          const isBest = score === Math.max(...totals) && match.rounds.length > 0;
          const avatars = avatarGroups?.[i] ?? defaultAvatars(match, labels, player, i);
          return (
            <div key={`${player}-${i}`} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <div className="flex min-h-14 items-center justify-center -space-x-3 rtl:space-x-reverse">
                {avatars.map((name) => (
                  <PlayerAvatar key={name} name={name} size="lg" />
                ))}
              </div>
              <span className="max-w-full truncate text-xs font-semibold text-slate-600 dark:text-slate-300">
                {player}
              </span>
              <div
                className={
                  'mt-1 w-full max-w-[4.5rem] rounded-xl border-2 py-1.5 text-center text-sm font-extrabold transition ' +
                  (isBest
                    ? 'border-[rgb(var(--accent))] bg-[rgba(var(--accent),0.1)] text-[rgb(var(--accent))] dark:text-[rgb(var(--accent-dark))]'
                    : 'border-slate-300/60 text-slate-700 dark:border-white/10 dark:text-slate-200')
                }
              >
                <CountUp value={score} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Team games show both partners' faces (same as the score table), not one face for the team name.
function defaultAvatars(match: Match, labels: string[], label: string, i: number): string[] {
  const isTeam = labels.length === 2 && (match.kind.includes('partners') || match.kind === 'tarneeb' || label.includes(' و ') || label.includes(' & '));
  if (!isTeam) return [label];
  const og = match.config?.originalNames as string[] | undefined;
  if (og && og.length >= 4) return [og[i], og[i + 2]];
  const parts = label.split(/ و | & /).map((n) => n.trim()).filter(Boolean);
  return parts.length >= 2 ? parts : [label];
}
