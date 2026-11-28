import { useNavigate } from 'react-router-dom';
import { useMatches } from '../store/matches';
import type { Match } from '../types';
import { gameWinnerOf, seriesWinsNeeded, type SeriesInfo } from '../logic/series';

/**
 * Best-of series support shared by every game. Call the hook at the top of the
 * component, then `view(...)` once the match is known.
 *   labels    – the competing sides (players or teams) in winner-index order
 *   winnerIdx – winner of the game on screen, if it is already decided
 */
export function useSeriesFlow() {
  const navigate = useNavigate();
  const { matches, finishMatch, createMatch } = useMatches();

  const view = (m: Match, labels: string[], winnerIdx?: number) => {
    const series = m.config?.series as SeriesInfo | undefined;
    const need = series ? seriesWinsNeeded(series.bestOf) : 0;

    const base: number[] = labels.map(() => 0);
    if (series) {
      // Only games played before this one, one result per game number.
      const seen = new Set<number>();
      for (const x of [...matches].sort((a, b) => b.updatedAt - a.updatedAt)) {
        const g = x.config?.series?.game ?? 0;
        if (x.id === m.id || x.config?.series?.id !== series.id || !x.finished || g >= series.game || seen.has(g)) continue;
        const w = gameWinnerOf(x);
        if (w !== undefined && w < base.length) { base[w] += 1; seen.add(g); }
      }
    }

    const current = m.finished ? gameWinnerOf(m) : winnerIdx;
    const tally = base.slice();
    if (series && current !== undefined && current >= 0 && current < tally.length) tally[current] += 1;

    const winnerOf = (t: number[]) => {
      const i = t.findIndex((v) => v >= need);
      return i === -1 ? null : i;
    };
    const seriesWinner = series ? winnerOf(tally) : null;
    const continues = !!series && seriesWinner === null;

    /** Finish the game; in a series either start the next game or end the series. */
    const finishGame = (winner?: number) => {
      finishMatch(m.id, winner);
      if (series && winner !== undefined && winner >= 0) {
        const t = base.slice();
        t[winner] += 1;
        if (winnerOf(t) === null) {
          const nextId = createMatch({
            kind: m.kind,
            players: m.players,
            teams: m.teams,
            config: { ...m.config, series: { ...series, game: series.game + 1 } },
          });
          navigate(`/match/${nextId}/${m.kind}`);
          return;
        }
      }
      navigate('/');
    };

    const finishLabel = (en: boolean, fallback: string) =>
      !series ? fallback : continues ? (en ? 'Next game' : 'اللعبة التالية') : en ? 'Finish series' : 'إنهاء البارتي';

    return { series, tally, seriesWinner, continues, finishGame, finishLabel, labels };
  };

  return { view };
}
