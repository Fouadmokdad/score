import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { Layout } from '../../components/Layout';
import { ScoreTable } from '../../components/ScoreTable';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { ManualFinishMatch } from '../../components/ManualFinishMatch';
import { useMatches, computeTotals } from '../../store/matches';
import {
  calcLikhaRound,
  LIKHA_DEFAULT_TARGET,
  LIKHA_PER_HAND,
  LIKHA_TEAM_GROUPS,
  likhaLoserTeam,
  likhaTeamTotals,
  seriesWinsNeeded,
} from '../../logic/likha';
import { Plus, Undo2, Flag, CalendarDays, Trophy } from 'lucide-react';
import { copy, gameText } from '../../i18n';
import { useSettings } from '../../store/settings';
import { RoundSheet } from '../../components/RoundSheet';
import { ShareButton } from '../../components/ShareButton';
import { ShareMatchCardModal } from '../../components/ShareMatchCardModal';

export default function LikhaGame() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { matches, getMatch, addRound, removeLastRound, finishMatch, createMatch, updateMatchConfig } = useMatches();
  const { language } = useSettings();
  const t = copy[language];
  const en = language === 'en';
  const match = id ? getMatch(id) : undefined;

  const [hearts, setHearts] = useState<number[]>([0, 0, 0, 0]);
  const [queen, setQueen] = useState<number | null>(null);
  const [ten, setTen] = useState<number | null>(null);
  const [showRoundForm, setShowRoundForm] = useState(false);
  const [error, setError] = useState('');
  const [showShareCard, setShowShareCard] = useState(false);

  if (!match) {
    return (
      <Layout back title={gameText[language].labels.likha}>
        <div className="card">{en ? 'Match not found.' : 'المباراة غير موجودة.'}</div>
      </Layout>
    );
  }

  const target = match.config.target ?? LIKHA_DEFAULT_TARGET;
  const totals = computeTotals(match);
  const reachedIdx = totals.findIndex((t) => t >= target);
  const matchOver = reachedIdx !== -1;

  // ── Teams & best-of series ──
  const teamMode = !!match.config.likhaTeams;
  const series = match.config.series as { id: string; bestOf: number; game: number } | undefined;
  const loserTeam = teamMode ? likhaLoserTeam(totals, target) : null;
  const winnerTeam: 0 | 1 | null = loserTeam === null ? null : ((1 - loserTeam) as 0 | 1);
  const teamLabel = (tm: number) => `${en ? 'Team' : 'الفريق'} ${tm === 0 ? 'A' : 'B'}`;
  const teamNamesOf = (tm: number) => LIKHA_TEAM_GROUPS[tm].map((i) => match.players[i]).join(en ? ' & ' : ' و ');
  const teamTotals = likhaTeamTotals(totals);
  const maxIdx = totals.indexOf(Math.max(...totals));
  const tally: [number, number] = [0, 0];
  if (series) {
    for (const m of matches) {
      const w = m.config?.winnerTeam;
      if (m.id !== match.id && m.config?.series?.id === series.id && (w === 0 || w === 1)) tally[w as 0 | 1] += 1;
    }
    if (winnerTeam !== null) tally[winnerTeam] += 1;
  }
  const winsNeeded = series ? seriesWinsNeeded(series.bestOf) : 0;
  const seriesWinner: 0 | 1 | null = series ? (tally[0] >= winsNeeded ? 0 : tally[1] >= winsNeeded ? 1 : null) : null;

  const HEARTS_TOTAL = 13;
  const QUEEN_POINTS = 13;
  const TEN_POINTS = 10;
  const heartsUsed = hearts.reduce((x, y) => x + y, 0);
  const heartsLeft = HEARTS_TOTAL - heartsUsed;
  const deltas = hearts.map((h, i) => h + (queen === i ? QUEEN_POINTS : 0) + (ten === i ? TEN_POINTS : 0));
  const roundTotal = deltas.reduce((x, y) => x + y, 0);
  const ready = heartsLeft === 0 && queen !== null && ten !== null;

  const setHeart = (i: number, d: number) =>
    setHearts((cur) => cur.map((h, k) => (k === i ? Math.max(0, h + d) : h)));

  const resetForm = () => {
    setHearts([0, 0, 0, 0]);
    setQueen(null);
    setTen(null);
    setError('');
  };
  const closeForm = () => {
    setShowRoundForm(false);
    resetForm();
  };

  const submit = () => {
    const r = calcLikhaRound({ scores: deltas });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    addRound(match.id, { deltas: r.deltas, meta: { contractLabel: r.contractLabel, hearts, queen, ten } });
    resetForm();
    setShowRoundForm(false);
  };

  const finish = () => {
    if (teamMode && winnerTeam !== null) {
      const group = LIKHA_TEAM_GROUPS[winnerTeam];
      const best = group.reduce((a, b) => (totals[a] <= totals[b] ? a : b));
      updateMatchConfig(match.id, { winnerTeam });
      finishMatch(match.id, best);
      if (series && seriesWinner === null) {
        // Series goes on: next game with the same players and teams.
        const { winnerTeam: _done, ...rest } = match.config;
        const nextId = createMatch({
          kind: 'likha',
          players: match.players,
          config: { ...rest, series: { ...series, game: series.game + 1 } },
        });
        navigate(`/match/${nextId}/likha`);
        return;
      }
      navigate('/');
      return;
    }
    const min = Math.min(...totals);
    finishMatch(match.id, totals.indexOf(min));
    navigate('/');
  };

  const matchDate = new Date(match.createdAt);
  const dateStr = en
    ? matchDate.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })
    : matchDate.toLocaleDateString('ar-SY-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
  const timeStr = matchDate.toLocaleTimeString(en ? 'en-US' : 'ar-SY-u-nu-latn', { hour: 'numeric', minute: '2-digit', hour12: true });

  return (
    <Layout back title={gameText[language].labels.likha} headerAction={<ShareButton targetId="score-table-capture" />}>
      <div id="score-table-capture" className="bg-[#f8fafc] dark:bg-[#1b1a17] -mx-1 px-1 pb-2">
      {/* Series banner */}
      {series && (
        <div className="mb-3 flex items-center justify-between rounded-2xl border border-black/[0.05] bg-white/80 px-4 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
          <div className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
            {en ? `Game ${series.game} · Best of ${series.bestOf}` : `اللعبة ${series.game} · أفضل ${series.bestOf}`}
          </div>
          <div dir="ltr" className="flex items-center gap-2 text-lg font-black tabular-nums">
            <span className="text-[rgb(var(--accent))] dark:text-[rgb(var(--accent-dark))]">A {tally[0]}</span>
            <span className="text-slate-300 dark:text-slate-600">–</span>
            <span className="text-amber-500">{tally[1]} B</span>
          </div>
        </div>
      )}

      {/* Hero card — players, totals, progress toward the limit */}
      <div className="card mb-3 !p-4">
        {(() => {
          const renderPlayer = (i: number) => {
            const p = match.players[i];
            const isBest = !teamMode && totals[i] === Math.min(...totals) && match.rounds.length > 0;
            const ratio = Math.min(1, totals[i] / target);
            const left = Math.max(0, target - totals[i]);
            const danger = ratio >= 0.9;
            const warn = ratio >= 0.7;
            const bar = danger ? 'bg-red-500' : warn ? 'bg-amber-400' : 'bg-emerald-500';
            return (
              <div key={i} className="flex min-w-0 flex-col items-center">
                <div className="relative">
                  <PlayerAvatar name={p} size="md" />
                  {isBest && (
                    <span className="absolute -top-2 -end-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-white shadow ring-2 ring-white dark:ring-[#1b1a17]">
                      <Trophy className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <span className="mt-1.5 w-full truncate text-center text-[11px] font-bold text-slate-500 dark:text-slate-400">{p}</span>
                <span
                  className={'mt-0.5 text-3xl font-black leading-none tabular-nums ' +
                    (danger ? 'text-red-500' : isBest ? 'text-[rgb(var(--accent))] dark:text-[rgb(var(--accent-dark))]' : 'text-slate-900 dark:text-white')}
                >
                  {totals[i]}
                </span>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
                  <div className={'h-full rounded-full transition-all duration-500 ' + bar} style={{ width: `${Math.max(4, ratio * 100)}%` }} />
                </div>
                <span className={'mt-1 text-[10px] font-extrabold tabular-nums ' + (danger ? 'text-red-500' : 'text-slate-400 dark:text-slate-500')}>
                  {left > 0 ? (en ? `${left} left` : `باقي ${left}`) : (en ? 'Limit' : 'الحد')}
                </span>
              </div>
            );
          };
          if (!teamMode) {
            return <div className="grid grid-cols-4 gap-2">{match.players.map((_, i) => renderPlayer(i))}</div>;
          }
          return (
            <div className="grid grid-cols-2 gap-3">
              {LIKHA_TEAM_GROUPS.map((group, tm) => {
                const lead = teamTotals[tm] === Math.min(...teamTotals) && match.rounds.length > 0;
                return (
                  <div
                    key={tm}
                    className={'rounded-2xl border p-2.5 ' + (lead ? 'border-[rgb(var(--accent))]/50 bg-[rgba(var(--accent),0.06)]' : 'border-slate-200/70 bg-slate-50/60 dark:border-white/[0.06] dark:bg-white/[0.02]')}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">{teamLabel(tm)}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/90 px-2 py-0.5 text-xs font-black tabular-nums text-white dark:bg-white/90 dark:text-slate-900">
                        {lead && <Trophy className="h-3 w-3 text-amber-400" />}
                        {teamTotals[tm]}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">{group.map((i) => renderPlayer(i))}</div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] font-semibold text-slate-400 dark:border-white/[0.06] dark:text-slate-500">
          <span>
            {teamMode ? (en ? 'Lower team total leads' : 'الأقل مجموعاً بالمقدمة') : en ? 'Winner: lowest score' : 'الفائز: الأقل نقاطاً'} · {en ? `Limit ${target}` : `الحد ${target}`}
          </span>
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />{dateStr}، {timeStr}</span>
        </div>
      </div>

      <ScoreTable match={match} lowerIsBetter editTotalRequired={LIKHA_PER_HAND} />
      </div>
      {!matchOver && !series && <ManualFinishMatch match={match} lowerIsBetter />}

      {!matchOver && !showRoundForm && (
        <>
          <div className="h-20" />
          <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.4rem+env(safe-area-inset-bottom))] z-30 px-4">
            <div className="mx-auto max-w-5xl">
              <button
                className="btn-primary pointer-events-auto w-full rounded-2xl py-4 text-base font-black shadow-xl shadow-black/25"
                onClick={() => setShowRoundForm(true)}
              >
                <Plus className="h-5 w-5 stroke-[3]" /> {en ? 'New round' : 'جولة جديدة'}
              </button>
            </div>
          </div>
        </>
      )}

      <RoundSheet open={!matchOver && showRoundForm} onClose={closeForm} title={en ? 'New Round' : 'جولة جديدة'} badge={gameText[language].labels.likha} accent="from-violet-500 via-purple-400 to-pink-500">
        <div className="space-y-3">
          {/* What is still unassigned in this hand */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-slate-700 dark:text-slate-200">{en ? 'Cards left to assign' : 'الورق المتبقي'}</span>
            <div className="flex gap-1.5">
              <span dir="ltr" className={'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-black ' + (heartsLeft === 0 ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400' : heartsLeft < 0 ? 'border-red-500/50 text-red-500' : 'border-slate-300/70 text-slate-600 dark:border-white/15 dark:text-slate-300')}>
                <span className="text-red-500">♥</span>{heartsLeft}
              </span>
              <span dir="ltr" className={'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-black ' + (queen !== null ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400' : 'border-slate-300/70 text-slate-600 dark:border-white/15 dark:text-slate-300')}>
                Q<span>♠</span>
              </span>
              <span dir="ltr" className={'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-black ' + (ten !== null ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400' : 'border-slate-300/70 text-slate-600 dark:border-white/15 dark:text-slate-300')}>
                10<span className="text-red-500">♦</span>
              </span>
            </div>
          </div>

          {match.players.map((p, i) => {
            const pts = deltas[i];
            const hasQueen = queen === i;
            const hasTen = ten === i;
            return (
              <div key={i} className="rounded-2xl border border-slate-200/70 bg-white p-3 shadow-sm dark:border-white/[0.06] dark:bg-white/[0.03]">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <PlayerAvatar name={p} size="sm" />
                    <span className="truncate text-sm font-extrabold text-slate-800 dark:text-slate-100">{p}</span>
                  </div>
                  <span dir="ltr" className={'rounded-full px-2.5 py-0.5 text-sm font-black tabular-nums ' + (pts > 0 ? 'bg-red-500/10 text-red-500' : 'bg-slate-100 text-slate-400 dark:bg-white/[0.05]')}>
                    +{pts}
                  </span>
                </div>
                <div className="grid grid-cols-[1fr_auto_auto] items-stretch gap-2">
                  {/* Hearts counter */}
                  <div dir="ltr" className="flex items-center justify-between rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05]">
                    <button
                      type="button"
                      aria-label="-"
                      disabled={hearts[i] === 0}
                      onClick={() => setHeart(i, -1)}
                      className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-xl font-black text-slate-600 shadow-sm transition active:scale-90 disabled:opacity-30 dark:bg-white/10 dark:text-slate-200"
                    >
                      −
                    </button>
                    <span className="flex items-center gap-1.5 text-xl font-black tabular-nums text-slate-900 dark:text-white">
                      <span className="text-base text-red-500">♥</span>{hearts[i]}
                    </span>
                    <button
                      type="button"
                      aria-label="+"
                      disabled={heartsLeft <= 0}
                      onClick={() => setHeart(i, 1)}
                      className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-xl font-black text-slate-600 shadow-sm transition active:scale-90 disabled:opacity-30 dark:bg-white/10 dark:text-slate-200"
                    >
                      +
                    </button>
                  </div>
                  {/* Queen of spades */}
                  <button
                    type="button"
                    onClick={() => setQueen(hasQueen ? null : i)}
                    disabled={queen !== null && !hasQueen}
                    dir="ltr"
                    className={'flex h-[52px] w-[60px] items-center justify-center rounded-xl border-2 text-base font-black transition active:scale-95 ' +
                      (hasQueen ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300') +
                      (queen !== null && !hasQueen ? ' opacity-25' : '')}
                  >
                    Q♠
                  </button>
                  {/* Ten of diamonds */}
                  <button
                    type="button"
                    onClick={() => setTen(hasTen ? null : i)}
                    disabled={ten !== null && !hasTen}
                    dir="ltr"
                    className={'flex h-[52px] w-[60px] items-center justify-center rounded-xl border-2 text-base font-black transition active:scale-95 ' +
                      (hasTen ? 'border-red-500 bg-red-500 text-white' : 'border-slate-200 text-red-500 dark:border-white/10') +
                      (ten !== null && !hasTen ? ' opacity-25' : '')}
                  >
                    10♦
                  </button>
                </div>
                {/* Quick hearts picker 1–13 */}
                <div dir="ltr" className="mt-2 grid grid-cols-7 gap-1">
                  {Array.from({ length: 13 }, (_, k) => k + 1).map((n) => {
                    const active = hearts[i] === n;
                    const blocked = !active && n > hearts[i] + heartsLeft;
                    return (
                      <button
                        key={n}
                        type="button"
                        disabled={blocked}
                        onClick={() => setHearts((cur) => cur.map((h, k) => (k === i ? (active ? 0 : n) : h)))}
                        className={'h-9 rounded-lg text-sm font-black tabular-nums transition active:scale-90 ' +
                          (active ? 'bg-red-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300') +
                          (blocked ? ' opacity-25' : '')}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {error && (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-3 text-center text-xs font-black text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="sticky -bottom-4 z-10 -mx-4 border-t border-slate-200/70 bg-[#f8fafc]/95 px-4 pb-4 pt-3 backdrop-blur dark:border-white/[0.06] dark:bg-[#1b1a17]/95">
            <button
              type="button"
              disabled={!ready}
              className="btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[15px] font-black disabled:opacity-40"
              onClick={submit}
            >
              <Plus className="h-5 w-5 stroke-[3]" />
              {ready ? (en ? 'Save Round' : 'حفظ الجولة') : (en ? `Assign all cards (${roundTotal}/${LIKHA_PER_HAND})` : `وزّع كل الورق (${roundTotal}/${LIKHA_PER_HAND})`)}
            </button>
          </div>
        </div>
      </RoundSheet>

      {matchOver && teamMode && winnerTeam !== null && (
        <div className="mt-4 space-y-2">
          <div className="card text-center">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {seriesWinner !== null ? (en ? 'Series winner' : 'فاز بالبارتي') : en ? 'Game winner' : 'فاز باللعبة'}
            </div>
            <div className="mt-1 text-2xl font-black text-[rgb(var(--accent))] dark:text-[rgb(var(--accent-dark))]">{teamLabel(winnerTeam)}</div>
            <div className="text-sm font-bold text-slate-600 dark:text-slate-300">{teamNamesOf(winnerTeam)}</div>
            <div className="mt-2 text-xs font-normal text-slate-500">
              {en
                ? `${match.players[maxIdx]} reached ${totals[maxIdx]} points, so ${teamLabel(1 - winnerTeam)} lost the game`
                : `${match.players[maxIdx]} وصل ${totals[maxIdx]} نقطة، فخسر ${teamLabel(1 - winnerTeam)} اللعبة`}
            </div>
            {series && (
              <div dir="ltr" className="mt-2 text-lg font-black tabular-nums">A {tally[0]} – {tally[1]} B</div>
            )}
          </div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" onClick={finish}>
              <Flag className="h-4 w-4" />{' '}
              {series && seriesWinner === null
                ? en ? 'Next game' : 'اللعبة التالية'
                : series
                  ? en ? 'Finish series' : 'إنهاء البارتي'
                  : en ? 'Finish match' : 'إنهاء المباراة'}
            </button>
            <button
              className="border-2 border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all"
              onClick={() => setShowShareCard(true)}
            >
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>{en ? 'Share Victory' : 'بطاقة الفوز'}</span>
            </button>
          </div>
        </div>
      )}

      {matchOver && !teamMode && (
        <div className="mt-4 space-y-2">
          <div className="card text-center font-bold text-[rgb(var(--accent))]">
            {en ? 'Winner' : 'الفائز'}: {match.players[totals.indexOf(Math.min(...totals))]} (
            {Math.min(...totals)} {en ? 'pts' : 'نقطة'})
            <div className="mt-1 text-xs font-normal text-slate-500">
              {en ? `${match.players[reachedIdx]} reached ${totals[reachedIdx]} points, so the game ended` : `${match.players[reachedIdx]} وصل ${totals[reachedIdx]} نقطة فانتهت اللعبة`}
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" onClick={finish}>
              <Flag className="h-4 w-4" /> {en ? 'Finish match' : 'إنهاء المباراة'}
            </button>
            <button
              className="border-2 border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all"
              onClick={() => setShowShareCard(true)}
            >
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>{en ? 'Share Victory' : 'بطاقة الفوز'}</span>
            </button>
          </div>
        </div>
      )}

      {showShareCard && (
        <ShareMatchCardModal matchId={match.id} onClose={() => setShowShareCard(false)} />
      )}
    </Layout>
  );
}
