import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, type PanInfo } from 'framer-motion';
import { Check, Pencil, X, Trash2, Star, Trophy } from 'lucide-react';
import type { Match } from '../types';
import type { Round } from '../types';
import { computeTotals, useMatches } from '../store/matches';
import { copy } from '../i18n';
import { useSettings } from '../store/settings';
import { PlayerAvatar } from './PlayerAvatar';
import { countHandWins } from '../logic/hand';
import { playHaptic } from '../utils/haptics';
import { useConfirm } from './ConfirmDialog';
import { CountUp } from './CountUp';

interface Props {
  match: Match;
  /** Names override (e.g. team names) */
  names?: string[];
  /** Fewer-is-better (Likha) — winner is min */
  lowerIsBetter?: boolean;
  editTotalRequired?: number;
}

export function ScoreTable({ match, names, lowerIsBetter, editTotalRequired }: Props) {
  const { language } = useSettings();
  const { updateRound } = useMatches();
  const confirm = useConfirm();
  const t = copy[language];
  const en = language === 'en';
  const totals = computeTotals(match);
  const labels = names ?? match.players;
  const lower = lowerIsBetter ?? ['likha', 'hand-solo', 'hand-partners'].includes(match.kind);
  const best = lower ? Math.min(...totals) : Math.max(...totals);
  const limit = match.kind === 'likha' ? Number(match.config?.target) || 101 : 0;
  const [actionRound, setActionRound] = useState<Round | null>(null);
  const compact = true;
  const [editingRound, setEditingRound] = useState<Round | null>(null);
  const [editValues, setEditValues] = useState<string[]>([]);
  const [editError, setEditError] = useState('');

  const startEdit = (round: Round) => {
    setEditingRound(round);
    setEditValues(labels.map((_, i) => String(round.deltas[i] ?? 0)));
    setEditError('');
  };

  const saveEdit = () => {
    if (!editingRound) return;
    const deltas = editValues.map((value) => Number(value) || 0);
    const total = deltas.reduce((sum, value) => sum + value, 0);
    if (editTotalRequired !== undefined && total !== editTotalRequired) {
      setEditError(
        en
          ? `Round total must be ${editTotalRequired}. Current total is ${total}.`
          : `مجموع الجولة يجب أن يكون ${editTotalRequired}. المجموع الحالي ${total}.`
      );
      return;
    }
    updateRound(match.id, editingRound.id, {
      deltas,
    });
    setEditingRound(null);
    setEditValues([]);
    setEditError('');
  };

  const deleteRound = async (round: Round) => {
    playHaptic();
    const ok = await confirm({
      title: en ? 'Delete round?' : 'حذف الجولة؟',
      message: en
        ? 'This round will be removed from the match score. This action cannot be undone.'
        : 'سيتم حذف هذه الجولة من نتيجة المباراة. لا يمكن التراجع عن هذا الإجراء.',
      confirmText: en ? 'Delete' : 'حذف',
      cancelText: en ? 'Cancel' : 'إلغاء',
      tone: 'danger',
    });
    if (ok) {
      useMatches.getState().removeRound(match.id, round.id);
    }
  };

  const handleRowSwipe = (round: Round, info: PanInfo) => {
    if (info.offset.x > 90 || info.velocity.x > 600) {
      startEdit(round);
      return;
    }
    if (info.offset.x < -90 || info.velocity.x < -600) {
      void deleteRound(round);
    }
  };

  const runningTotals = (() => {
    const isHand = match.kind === 'hand-partners' || match.kind === 'hand-solo';
    const sides = match.players.length;
    const wins = isHand ? countHandWins(match.rounds, sides) : new Array(sides).fill(0);
    const winsDiff = sides === 2 ? wins[0] - wins[1] : 0;
    return totals.map((score, i) => {
      if (!isHand || sides !== 2) return score;
      if (winsDiff > 0 && i === 0) return score - winsDiff * 100;
      if (winsDiff < 0 && i === 1) return score - Math.abs(winsDiff) * 100;
      return score;
    });
  })();

  return (
    <div className="w-full max-w-full p-0">
      
      {/* Table Container */}
      <div className="overflow-hidden rounded-[1.5rem] border border-black/[0.05] bg-white/95 shadow-[0_4px_24px_rgb(15,23,42,0.03)] dark:border-white/[0.06] dark:bg-[#201f1b] hide-on-share mt-3">
        <table className={(compact ? 'table-fixed text-xs' : 'text-sm') + ' w-full border-collapse'}>
          <thead className="bg-gradient-to-r from-black/[0.015] to-transparent dark:from-[#1a1915] dark:to-[#1a1915]/80 border-b border-black/[0.04] dark:border-white/[0.06]">
            <tr>
              <th className={(compact ? 'w-12 px-1' : 'w-20') + ' py-3.5 text-slate-400 font-black text-center text-[10px] uppercase tracking-widest'}>#</th>
              {labels.map((p, i) => {
                const isTeam = labels.length === 2 && (match.kind.includes('partners') || p.includes(' و ') || p.includes(' & '));
                let t1, t2;
                if (isTeam) {
                  if (match.config?.originalNames && match.config.originalNames.length >= 4) {
                    t1 = match.config.originalNames[i];
                    t2 = match.config.originalNames[i + 2];
                  } else {
                    const parts = p.split(/ و | & /);
                    t1 = parts[0] || 'P1';
                    t2 = parts[1] || 'P2';
                  }
                }

                return (
                  <th key={i} className={(compact ? 'px-1 py-3.5' : 'max-w-28 sm:max-w-none py-3.5') + ' font-black text-slate-700 dark:text-slate-200 text-center'}>
                    {compact ? (
                      <span className="flex min-w-0 flex-col items-center gap-1.5">
                        {isTeam && t1 && t2 ? (
                          <div className="flex items-center justify-center -space-x-1.5 space-x-reverse">
                            <div className="z-10 rounded-full ring-2 ring-white dark:ring-[#201f1b]">
                              <PlayerAvatar name={t1} size="sm" />
                            </div>
                            <div className="z-0 rounded-full ring-2 ring-white dark:ring-[#201f1b]">
                              <PlayerAvatar name={t2} size="sm" />
                            </div>
                          </div>
                        ) : (
                          <PlayerAvatar name={p} size="sm" />
                        )}
                        <span className="w-full truncate text-[10px] font-bold leading-tight text-slate-600 dark:text-slate-300">
                          {p}
                        </span>
                      </span>
                    ) : (
                      <PlayerAvatar name={p} size="sm" showName className="justify-center" />
                    )}
                  </th>
                );
              })}

            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.03] dark:divide-white/[0.03]">
            {match.rounds.map((r, idx) => (
              <motion.tr
                key={r.id}
                layout
                initial={{ opacity: 0, y: -18 }}
                animate={{ opacity: 1, y: 0, x: 0 }}
                exit={{ opacity: 0, y: 18 }}
                transition={{ duration: 0.25 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.32}
                onDragEnd={(_, info) => handleRowSwipe(r, info)}
                onTap={() => { playHaptic(); setActionRound(r); }}
                className="group cursor-pointer active:bg-[rgba(var(--accent),0.06)] hover:bg-slate-50/60 dark:hover:bg-white/[0.015] transition-colors touch-pan-y"
              >
                <td className={(compact ? 'px-1 py-3.5' : 'py-3.5') + ' table-cell text-center'}>
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/[0.04] text-[10px] font-black text-slate-500 dark:bg-white/8 dark:text-slate-400">
                    {idx + 1}
                  </span>
                </td>
                {r.deltas.map((d, i) => {
                  const isHandWinner = r.meta?.handWinner === i;
                  // Good/bad depends on the game: in Likha and Hand fewer points is better.
                  const good = lower ? d < 0 : d > 0;
                  const bad = lower ? d > 0 : d < 0;
                  return (
                    <td key={i} className={(compact ? 'px-1 py-3' : 'py-3') + ' table-cell align-middle text-center'}>
                      <div className="flex flex-col items-center justify-center gap-0.5">
                        <span className={`inline-flex min-w-[2.25rem] items-center justify-center gap-0.5 rounded-lg px-1.5 py-1 text-xs font-black tabular-nums ${
                          isHandWinner
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : good
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                              : bad
                                ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                                : 'text-slate-300 dark:text-slate-600'
                        }`}>
                          <span dir="ltr">{d === 0 ? '–' : d > 0 ? `+${d}` : d}</span>
                          {isHandWinner && (
                            <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                          )}
                        </span>
                        {r.meta?.contractLabels?.[i] && (
                          <div className="text-[8px] font-medium text-slate-400 dark:text-slate-600">
                            {r.meta.contractLabels[i]}
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}

              </motion.tr>
            ))}
            {match.rounds.length === 0 && (
              <tr>
                <td colSpan={labels.length + 1} className="table-cell py-14 text-center text-slate-400 dark:text-slate-500 font-medium">
                  {t.noRounds}
                </td>
              </tr>
            )}
          </tbody>
          {match.rounds.length > 0 && (
            <tfoot>
              {(() => {
                const isHand = match.kind === 'hand-partners' || match.kind === 'hand-solo';
                const sides = match.players.length;
                const wins = isHand ? countHandWins(match.rounds, sides) : new Array(sides).fill(0);
                const winsDiff = sides === 2 ? wins[0] - wins[1] : 0;
                const displayTotals = totals.map((t, i) => {
                  if (!isHand || sides !== 2) return t;
                  if (winsDiff > 0 && i === 0) return t - winsDiff * 100;
                  if (winsDiff < 0 && i === 1) return t - Math.abs(winsDiff) * 100;
                  return t;
                });
                const displayBest = lower ? Math.min(...displayTotals) : Math.max(...displayTotals);
                return (
                  <tr className="border-t-2 border-black/[0.06] dark:border-white/[0.07]">
                    <td className={(compact ? 'px-1 py-4 text-[10px]' : 'py-4') + ' table-cell font-black text-slate-400 dark:text-slate-500 text-center'}>
                      <span className="text-lg leading-none" title={t.total}>Σ</span>
                    </td>
                    {displayTotals.map((dt, i) => {
                      const isBest = dt === displayBest && match.rounds.length > 0;
                      const over = limit > 0 && dt >= limit;
                      const near = limit > 0 && !over && dt >= limit * 0.8;
                      return (
                        <td key={i} className={(compact ? 'px-1 py-3' : 'py-3') + ' table-cell align-middle text-center'}>
                          <div
                            className={
                              'mx-auto flex w-full max-w-[4.5rem] flex-col items-center gap-0.5 rounded-xl py-1.5 ' +
                              (over
                                ? 'bg-red-500/15 ring-1 ring-red-500/40'
                                : isBest
                                  ? 'bg-gradient-to-b from-amber-400/20 to-amber-500/5 ring-1 ring-amber-500/40'
                                  : near
                                    ? 'bg-orange-500/10'
                                    : '')
                            }
                          >
                            <span dir="ltr" className={`text-base font-black tabular-nums ${
                              over
                                ? 'text-red-500'
                                : isBest
                                  ? 'text-amber-500'
                                  : near
                                    ? 'text-orange-500'
                                    : 'text-slate-700 dark:text-slate-200'
                            }`}>
                              <CountUp value={dt} />
                            </span>
                            {isBest && !over && <Trophy className="h-3 w-3 text-amber-500" />}
                            {over && <span className="text-[9px] font-black text-red-500">{en ? 'LIMIT' : 'الحد'}</span>}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })()}
            </tfoot>
          )}
        </table>
      </div>

      {actionRound &&
        createPortal(
          <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/60 px-3 pb-4 backdrop-blur-sm" onClick={() => setActionRound(null)}>
            <div className="w-full max-w-md rounded-[1.75rem] border border-white/[0.08] bg-white p-3 shadow-2xl dark:bg-[#1c1b18]" onClick={(e) => e.stopPropagation()}>
              <div className="mb-2 text-center text-xs font-extrabold text-slate-500 dark:text-slate-400">
                {en ? 'Round' : 'الجولة'} {match.rounds.findIndex((r) => r.id === actionRound.id) + 1}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  style={{ background: 'rgb(var(--accent) / 0.12)' }}
                  className="flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black text-[rgb(var(--accent))] dark:text-[rgb(var(--accent-dark))]"
                  onClick={() => { const r = actionRound; setActionRound(null); startEdit(r); }}
                >
                  <Pencil className="h-4 w-4" /> {en ? 'Edit' : 'تعديل'}
                </button>
                <button
                  className="flex items-center justify-center gap-2 rounded-2xl bg-red-500/10 py-3.5 text-sm font-black text-red-600 dark:text-red-400"
                  onClick={() => { const r = actionRound; setActionRound(null); void deleteRound(r); }}
                >
                  <Trash2 className="h-4 w-4" /> {en ? 'Delete' : 'حذف'}
                </button>
              </div>
              <button className="mt-2 w-full rounded-2xl py-3 text-sm font-bold text-slate-400" onClick={() => setActionRound(null)}>
                {en ? 'Cancel' : 'إلغاء'}
              </button>
            </div>
          </div>,
          document.body
        )}

      {editingRound &&
        createPortal(
          <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 px-3 pb-4 pt-16 backdrop-blur-sm sm:items-center sm:p-4">
            <div className="relative max-h-[calc(100vh-5rem)] w-full max-w-md overflow-hidden rounded-[2rem] border border-white/[0.08] bg-white shadow-2xl dark:bg-[#1c1b18]">
              {/* Accent bar */}
              <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[rgb(var(--accent))] to-[rgb(var(--accent-dark))]" />
              <div className="overflow-y-auto p-5 pt-6">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {en ? 'Edit round' : 'تعديل الجولة'} #{match.rounds.findIndex((r) => r.id === editingRound.id) + 1}
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      {editTotalRequired
                        ? en
                          ? `Update the saved scores. Total must be ${editTotalRequired}.`
                          : `عدّل نقاط الجولة المحفوظة. المجموع يجب أن يكون ${editTotalRequired}.`
                        : en
                          ? 'Update the saved scores. Empty fields are saved as 0.'
                          : 'عدّل نقاط الجولة المحفوظة. الخانة الفاضية تنحفظ 0.'}
                    </p>
                  </div>
                  <button
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/60 bg-slate-100/60 text-slate-500 transition hover:bg-slate-200/60 dark:border-white/[0.04] dark:bg-white/[0.03] dark:text-slate-400"
                    onClick={() => setEditingRound(null)}
                    aria-label={en ? 'Close' : 'إغلاق'}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {labels.map((player, i) => (
                    <div key={i} className="flex flex-col gap-1.5 rounded-[1.25rem] border border-slate-200/60 bg-slate-50/60 p-2.5 dark:border-white/[0.04] dark:bg-white/[0.02]">
                      <div className="truncate text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">{player}</div>
                      <input
                        type="number"
                        inputMode="numeric"
                        className="w-full h-11 text-center text-base font-black placeholder:text-slate-300 dark:placeholder:text-slate-700 bg-white/80 dark:bg-[#1a1915]/70 border-2 border-slate-200/80 dark:border-white/5 rounded-xl outline-none focus:border-[rgb(var(--accent))] focus:ring-4 focus:ring-[rgba(var(--accent),0.1)] transition-all duration-200"
                        value={editValues[i] ?? ''}
                        onChange={(e) => {
                          const next = [...editValues];
                          const value = e.target.value;
                          next[i] = value === '' ? '' : String(Number(value) || 0);
                          setEditValues(next);
                        }}
                      />
                    </div>
                  ))}
                </div>

                {editTotalRequired !== undefined && (
                  <div className={`mt-3 text-center text-xs font-black ${
                    editValues.reduce((sum, value) => sum + (Number(value) || 0), 0) === editTotalRequired
                      ? 'text-[rgb(var(--accent))] dark:text-[rgb(var(--accent-dark))]'
                      : 'text-slate-500'
                  }`}>
                    {en ? 'Current total' : 'المجموع الحالي'}:{' '}
                    {editValues.reduce((sum, value) => sum + (Number(value) || 0), 0)} / {editTotalRequired}
                  </div>
                )}

                {editError && (
                  <div className="mt-3 rounded-2xl bg-red-500/10 border border-red-500/20 p-3 text-xs font-black text-red-600 dark:text-red-400 text-center">
                    {editError}
                  </div>
                )}

                <div className="mt-5 grid grid-cols-2 gap-2">
                  <button
                    className="py-3 rounded-2xl border border-slate-200/60 dark:border-white/[0.05] bg-transparent text-slate-400 dark:text-slate-500 text-sm font-bold hover:bg-slate-100/60 dark:hover:bg-white/[0.03] transition-all"
                    onClick={() => setEditingRound(null)}
                  >
                    {en ? 'Cancel' : 'إلغاء'}
                  </button>
                  <button
                    className="btn-primary py-3 rounded-2xl text-sm font-black flex items-center justify-center gap-1.5"
                    onClick={saveEdit}
                  >
                    <Check className="h-4 w-4 stroke-[3]" /> {en ? 'Save' : 'حفظ'}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
