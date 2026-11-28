import { useNavigate } from 'react-router-dom';
import { Flag } from 'lucide-react';
import type { Match } from '../types';
import { computeTotals, useMatches } from '../store/matches';
import { useSettings } from '../store/settings';
import { useConfirm } from './ConfirmDialog';

interface Props {
  match: Match;
  lowerIsBetter?: boolean;
  winnerIndex?: number;
  /** Series games: let the game decide what happens next instead of going to history. */
  onFinish?: (winner: number) => void;
}

export function ManualFinishMatch({ match, lowerIsBetter, winnerIndex, onFinish }: Props) {
  const navigate = useNavigate();
  const { finishMatch } = useMatches();
  const { language } = useSettings();
  const confirm = useConfirm();
  const en = language === 'en';

  if (match.finished) return null;

  const finish = async () => {
    const ok = await confirm({
      title: en ? 'End match' : 'إنهاء المباراة',
      message: en
        ? 'This match will move to finished history using the current score.'
        : 'ستنقل هذه المباراة إلى السجل كمنتهية اعتماداً على النقاط الحالية.',
      confirmText: en ? 'End match' : 'إنهاء',
      cancelText: en ? 'Cancel' : 'إلغاء',
      tone: 'warning',
    });
    if (!ok) return;

    const totals = computeTotals(match);
    const selectedWinner =
      winnerIndex ??
      (lowerIsBetter
        ? totals.indexOf(Math.min(...totals))
        : totals.indexOf(Math.max(...totals)));

    if (onFinish) {
      onFinish(selectedWinner);
      return;
    }
    finishMatch(match.id, selectedWinner);
    navigate('/history');
  };

  return (
    <button
      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-slate-400 transition hover:text-amber-500 active:scale-[0.98] dark:text-slate-500 dark:hover:text-amber-400"
      onClick={finish}
    >
      <Flag className="h-3.5 w-3.5" /> {en ? 'End match manually' : 'إنهاء المباراة يدوياً'}
    </button>
  );
}
