import type { Match } from '../types';

export interface SeriesInfo {
  id: string;
  bestOf: number;
  game: number;
}

export const seriesWinsNeeded = (bestOf: number) => Math.ceil(bestOf / 2);

export const newSeriesId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** The side (player or team) that won a finished game of a series. */
export function gameWinnerOf(m: Match): number | undefined {
  const t = m.config?.winnerTeam;
  if (t === 0 || t === 1) return t;
  return typeof m.winnerIndex === 'number' && m.winnerIndex >= 0 ? m.winnerIndex : undefined;
}

/** The sides that compete in a series (teams for team games, players otherwise). */
export function seriesSides(first: Match, en: boolean): { labels: string[]; groups?: number[][] } {
  const and = en ? ' & ' : ' و ';
  if (first.kind === 'likha' && first.config?.likhaTeams) {
    return {
      labels: [en ? 'Team A' : 'الفريق A', en ? 'Team B' : 'الفريق B'],
      groups: [[0, 1], [2, 3]],
    };
  }
  if ((first.kind === 'trix-partners' || first.kind === 'complex-partners') && first.players.length >= 4) {
    return {
      labels: [first.players[0] + and + first.players[2], first.players[1] + and + first.players[3]],
      groups: [[0, 2], [1, 3]],
    };
  }
  return { labels: first.players };
}
