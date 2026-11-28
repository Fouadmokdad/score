import type { Match } from '../types';
import { computeTotals } from '../store/matches';

export interface MatchParticipants {
  /** Every human who played, one entry per person */
  names: string[];
  /** Score of each person's side (team score for team games) */
  scores: number[];
  /** People who won the game */
  winners: Set<string>;
}

const PARTNER_KINDS = ['hand-partners', 'tarneeb', 'trix-partners', 'complex-partners'];
const LOWER_IS_BETTER = ['likha', 'hand-solo', 'hand-partners'];

/**
 * Single source of truth for "who played and who won" a finished game, shared by
 * the leaderboard and the stats page so both always agree.
 */
export function matchParticipants(m: Match): MatchParticipants | null {
  const totals = computeTotals(m);
  const original = (m.config?.originalNames as string[] | undefined) ?? [];

  let names: string[] = [];
  let scores: number[] = [];
  // sides[i] = indices (into names) of the people on side i; winner index refers to a side
  let sides: number[][] = [];

  if (PARTNER_KINDS.includes(m.kind) && original.length >= 4) {
    names = [original[0], original[1], original[2], original[3]];
    // Team 0 = seats 0 and 2, team 1 = seats 1 and 3
    sides = [[0, 2], [1, 3]];
    const teamTotals = totals.length >= 4 ? [totals[0] + totals[2], totals[1] + totals[3]] : [totals[0], totals[1]];
    scores = [teamTotals[0], teamTotals[1], teamTotals[0], teamTotals[1]];
  } else if (m.kind === 'likha' && m.config?.likhaTeams && m.players.length >= 4) {
    names = m.players.map((p) => p.trim());
    sides = [[0, 1], [2, 3]];
    scores = names.map((_, i) => totals[i] ?? 0);
  } else {
    m.players.forEach((p, i) => {
      const parts = p.split(/ و | & /).map((n) => n.trim());
      const idxs: number[] = [];
      parts.forEach((n) => {
        idxs.push(names.length);
        names.push(n);
        scores.push(totals[i] ?? 0);
      });
      sides.push(idxs);
    });
  }

  // Which side won?
  let winnerSide: number | undefined;
  const wt = m.config?.winnerTeam;
  if (m.kind === 'likha' && m.config?.likhaTeams && (wt === 0 || wt === 1)) winnerSide = wt;
  else if (typeof m.winnerIndex === 'number' && m.winnerIndex >= 0) winnerSide = m.winnerIndex;
  else if (totals.length > 0) {
    // Old games without a recorded winner: fall back to the score
    const lower = LOWER_IS_BETTER.includes(m.kind);
    const best = lower ? Math.min(...totals) : Math.max(...totals);
    winnerSide = totals.indexOf(best);
  }
  if (winnerSide === undefined) return null;

  // Trix/Complex partners store a team index (0/1) even though totals has 4 seats.
  const sideIdxs = sides[winnerSide];
  if (!sideIdxs) return null;
  const winners = new Set(sideIdxs.map((i) => names[i]));
  return { names, scores, winners };
}
