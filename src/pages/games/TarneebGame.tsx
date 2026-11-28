import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { Flag, Plus, Trophy, Pencil, Hand } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { ManualFinishMatch } from '../../components/ManualFinishMatch';
import { ScoreTable } from '../../components/ScoreTable';
import { RoundSheet } from '../../components/RoundSheet';
import { ChipRow } from '../../components/ChipRow';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { ShareButton } from '../../components/ShareButton';
import { GameScoreHeader } from '../../components/GameScoreHeader';
import { copy, gameText } from '../../i18n';
import {
  calcTarneeb400Round,
  calcTarneebRound,
  getTarneeb400Winner,
  TARNEEB_400_TARGET,
  TARNEEB_DEFAULT_TARGET,
  tarneeb400MinBid,
  tarneeb400MinTotalBid,
} from '../../logic/tarneeb';
import { useSeriesFlow } from '../../hooks/useSeriesFlow';
import { SeriesBanner, SeriesResult } from '../../components/SeriesBanner';
import { computeTotals, useMatches } from '../../store/matches';
import { useSettings } from '../../store/settings';
import { ShareMatchCardModal } from '../../components/ShareMatchCardModal';

type Variant = 'regular' | '400';

export default function TarneebGame({ variant }: { variant: Variant }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getMatch, addRound, updateMatchConfig } = useMatches();
  const sf = useSeriesFlow();
  const { language } = useSettings();
  const t = copy[language];
  const en = language === 'en';
  const match = id ? getMatch(id) : undefined;

  const [showRoundForm, setShowRoundForm] = useState(false);
  const [error, setError] = useState('');
  const [showShareCard, setShowShareCard] = useState(false);

  const [bidderTeam, setBidderTeam] = useState(-1);
  const [bidTricks, setBidTricks] = useState(0);
  const [wonTricks, setWonTricks] = useState('');

  const [bids, setBids] = useState<string[]>(['2', '2', '2', '2']);
  const [tricks, setTricks] = useState<string[]>(['', '', '', '']);
  // 400 is entered in two steps: bids before the hand, tricks after it
  const [phase, setPhase] = useState<'bids' | 'tricks'>('bids');

  if (!match) {
    return (
      <Layout back title={variant === '400' ? gameText[language].labels['tarneeb-400'] : gameText[language].labels.tarneeb}>
        <div className="card">{en ? 'Match not found.' : 'المباراة غير موجودة.'}</div>
      </Layout>
    );
  }

  const totals = computeTotals(match);
  const target = variant === '400' ? TARNEEB_400_TARGET : match.config.target ?? TARNEEB_DEFAULT_TARGET;
  const winnerIndex = variant === '400' ? getTarneeb400Winner(totals) : totals.findIndex((total) => total >= target);
  const matchOver = winnerIndex !== -1;
  const sv = sf.view(match, match.players, matchOver ? winnerIndex : undefined);

  const pendingBid = variant === 'regular' ? (match.config?.pendingBid as { team: number; bid: number } | undefined) : undefined;
  const confirmRegular = () => {
    if (bidderTeam < 0) return setError(en ? 'Pick the bidding team' : 'اختار الفريق صاحب الطلب');
    if (bidTricks < 7) return setError(en ? 'Pick the bid' : 'اختار الطلب');
    setError('');
    updateMatchConfig(match.id, { pendingBid: { team: bidderTeam, bid: bidTricks } });
    setShowRoundForm(false);
  };
  const openRegularTricks = () => {
    if (!pendingBid) return;
    setBidderTeam(pendingBid.team);
    setBidTricks(pendingBid.bid);
    setWonTricks('');
    setPhase('tricks');
    setError('');
    setShowRoundForm(true);
  };
  const editRegularBid = () => {
    if (!pendingBid) return;
    setBidderTeam(pendingBid.team);
    setBidTricks(pendingBid.bid);
    setWonTricks('');
    setPhase('bids');
    setError('');
    setShowRoundForm(true);
  };

  const pendingBids = variant === '400' ? (match.config?.pendingBids as number[] | undefined) : undefined;

  const openBids = (prefill?: number[]) => {
    setBids(prefill ? prefill.map(String) : ['', '', '', '']);
    setTricks(['', '', '', '']);
    setPhase('bids');
    setError('');
    setShowRoundForm(true);
  };
  const openTricks = () => {
    if (!pendingBids) return;
    setBids(pendingBids.map(String));
    setTricks(['', '', '', '']);
    setPhase('tricks');
    setError('');
    setShowRoundForm(true);
  };
  const confirmBids = () => {
    const eff = bids.map((bid, i) => Math.max(tarneeb400MinBid(totals[i]), Number(bid) || 0));
    const total = eff.reduce((a, b) => a + b, 0);
    const minTotal = tarneeb400MinTotalBid(totals);
    if (total < minTotal) return setError(en ? `Total bids must be at least ${minTotal} (now ${total})` : `مجموع الطلبات لازم يكون ${minTotal} أو أكثر (هلق ${total})`);
    setError('');
    updateMatchConfig(match.id, { pendingBids: eff });
    setShowRoundForm(false);
  };

  // Every new round starts empty.
  const openRoundForm = () => {
    setBidderTeam(-1);
    setBidTricks(0);
    setWonTricks('');
    setBids(['', '', '', '']);
    setTricks(['', '', '', '']);
    setPhase('bids');
    setError('');
    setShowRoundForm(true);
  };

  const submitRegular = () => {
    if (bidderTeam < 0) return setError(en ? 'Pick the bidding team' : 'اختار الفريق صاحب الطلب');
    if (bidTricks < 7) return setError(en ? 'Pick the bid' : 'اختار الطلب');
    if (wonTricks === '') return setError(en ? 'Pick the tricks won' : 'اختار عدد اللمات');
    const r = calcTarneebRound({
      bidderTeam,
      bidTricks,
      wonTricks: Number(wonTricks) || 0,
    });
    if (!r.ok) return setError(r.error);
    setError('');
    addRound(match.id, {
      deltas: r.deltas,
      meta: { contractLabel: r.contractLabel, bidderTeam, bidTricks, wonTricks: Number(wonTricks) || 0 },
    });
    updateMatchConfig(match.id, { pendingBid: undefined });
    setWonTricks('');
    setShowRoundForm(false);
  };

  const submit400 = () => {
    const parsedBids = bids.map((bid, i) => Math.max(tarneeb400MinBid(totals[i]), Number(bid) || 0));
    const parsedTricks = tricks.map((trick) => Number(trick) || 0);
    const r = calcTarneeb400Round({ bids: parsedBids, tricks: parsedTricks, totalsBefore: totals });
    if (!r.ok) return setError(r.error);
    setError('');
    addRound(match.id, { deltas: r.deltas, meta: { contractLabel: r.contractLabel, bids: parsedBids, tricks: parsedTricks } });
    updateMatchConfig(match.id, { pendingBids: undefined });
    setTricks(['', '', '', '']);
    setShowRoundForm(false);
  };

  const finish = () => {
    sv.finishGame(winnerIndex >= 0 ? winnerIndex : undefined);
  };

  const og: string[] = match.config?.originalNames ?? [];
  const avatarGroups: string[][] = og.length >= 4 ? [[og[0], og[2]], [og[1], og[3]]] : match.players.map((p) => p.split(/ و | & /));

  const title = variant === '400' ? gameText[language].labels['tarneeb-400'] : gameText[language].labels.tarneeb;

  return (
    <Layout back title={title} headerAction={<ShareButton targetId="score-table-capture" />}>
      <div id="score-table-capture" className="bg-[#f8fafc] dark:bg-[#1b1a17] -mx-1 px-1 pb-2">
        {sv.series && <SeriesBanner series={sv.series} tally={sv.tally} labels={sv.labels} winner={sv.seriesWinner} />}
        <GameScoreHeader match={match} />
        <div className="game-status">
          <span>{t.round} {match.rounds.length + 1}</span>
          <span>{en ? 'Target' : 'الهدف'}: {target}</span>
        </div>

        <ScoreTable match={match} />
      </div>

      {!matchOver && <ManualFinishMatch match={match} onFinish={sv.series ? sv.finishGame : undefined} />}

      {/* 400: the hand being played, with everyone's bid */}
      {!matchOver && pendingBids && (
        <div className="card mt-4 !p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
              </span>
              <span className="text-sm font-black text-slate-800 dark:text-white">
                {en ? `Round ${match.rounds.length + 1} · in play` : `الجولة ${match.rounds.length + 1} · عم تنلعب`}
              </span>
            </div>
            <span dir="ltr" className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-black text-amber-600 dark:text-amber-400">
              {en ? 'Bids' : 'الطلبات'} {pendingBids.reduce((a, b) => a + b, 0)}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {match.players.map((p, i) => (
              <div key={i} className="flex min-w-0 flex-col items-center gap-1 rounded-2xl bg-black/[0.03] py-2 dark:bg-white/[0.04]">
                <PlayerAvatar name={p} size="sm" />
                <span className="w-full truncate px-1 text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">{p}</span>
                <span className="text-xl font-black leading-none text-amber-500 tabular-nums">{pendingBids[i]}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
            <button className="btn-primary py-3.5 text-base" onClick={openTricks}>
              <Hand className="h-4 w-4" /> {en ? 'Enter tricks' : 'خلصت؟ حطّ اللمّات'}
            </button>
            <button
              className="flex items-center gap-1.5 rounded-2xl border border-black/[0.08] px-3.5 text-sm font-bold text-slate-500 dark:border-white/10 dark:text-slate-300"
              onClick={() => openBids(pendingBids)}
            >
              <Pencil className="h-4 w-4" /> {en ? 'Bids' : 'الطلبات'}
            </button>
          </div>
        </div>
      )}

      {/* Regular: the hand being played, with the bid */}
      {!matchOver && pendingBid && (
        <div className="card mt-4 !p-3">
          <div className="mb-2.5 flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
            </span>
            <span className="text-sm font-black text-slate-800 dark:text-white">
              {en ? `Round ${match.rounds.length + 1} · in play` : `الجولة ${match.rounds.length + 1} · عم تنلعب`}
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-black/[0.03] p-3 dark:bg-white/[0.04]">
            <div className="flex -space-x-2 rtl:space-x-reverse">
              {(avatarGroups[pendingBid.team] || []).map((n, k) => (
                <div key={k} className="rounded-full ring-2 ring-white dark:ring-[#1b1a17]"><PlayerAvatar name={n} size="md" /></div>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-extrabold text-slate-800 dark:text-white">{match.players[pendingBid.team]}</div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{en ? 'Bidding team' : 'الفريق صاحب الطلب'}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-black leading-none text-amber-500 tabular-nums">{pendingBid.bid}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{en ? 'bid' : 'طالبين'}</div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
            <button className="btn-primary py-3.5 text-base" onClick={openRegularTricks}>
              <Hand className="h-4 w-4" /> {en ? 'Enter tricks' : 'خلصت؟ حطّ اللمّات'}
            </button>
            <button
              className="flex items-center gap-1.5 rounded-2xl border border-black/[0.08] px-3.5 text-sm font-bold text-slate-500 dark:border-white/10 dark:text-slate-300"
              onClick={editRegularBid}
            >
              <Pencil className="h-4 w-4" /> {en ? 'Bid' : 'الطلب'}
            </button>
          </div>
        </div>
      )}

      {!matchOver && !showRoundForm && !pendingBids && !pendingBid && (
        <button className="btn-primary mt-4 w-full py-4 text-lg" onClick={variant === '400' ? () => openBids() : openRoundForm}>
          <Plus className="h-4 w-4" /> {en ? 'New round · bids' : 'جولة جديدة · الطلب'}
        </button>
      )}

      <RoundSheet open={!matchOver && showRoundForm} onClose={() => { setShowRoundForm(false); setError(''); }} title={phase === 'bids' ? (en ? 'Round bid' : variant === '400' ? 'طلبات الجولة' : 'طلب الجولة') : en ? 'Tricks taken' : variant === '400' ? 'قدّيش أكل كل واحد؟' : 'قدّيش أكلوا؟'} badge={(variant === '400' ? gameText[language].labels['tarneeb-400'] : gameText[language].labels.tarneeb)} accent="from-amber-500 via-orange-400 to-rose-500">
        <div>
          <div className="space-y-5 pb-1">


            {variant === 'regular' ? (
              <RegularRoundForm
                en={en}
                teams={match.players}
                avatarGroups={avatarGroups}
                bidderTeam={bidderTeam}
                setBidderTeam={setBidderTeam}
                bidTricks={bidTricks}
                setBidTricks={setBidTricks}
                wonTricks={wonTricks}
                setWonTricks={setWonTricks}
                phase={phase}
              />
            ) : (
              <Tarneeb400RoundForm
                en={en}
                players={match.players}
                totals={totals}
                bids={bids}
                setBids={setBids}
                tricks={tricks}
                setTricks={setTricks}
                phase={phase}
              />
            )}

            {error && (
              <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-3.5 text-xs font-black text-red-600 dark:text-red-400 text-center">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="sticky -bottom-4 z-10 -mx-4 flex flex-col gap-2 border-t border-slate-200/70 bg-[#f8fafc]/95 px-4 pb-4 pt-3 backdrop-blur dark:border-white/[0.06] dark:bg-[#1b1a17]/95">
              <button
                type="button"
                className="btn-primary w-full py-4 rounded-2xl text-[15px] font-black flex items-center justify-center gap-2"
                onClick={phase === 'bids' ? (variant === 'regular' ? confirmRegular : confirmBids) : variant === 'regular' ? submitRegular : submit400}
              >
                <Plus className="h-5 w-5 stroke-[3]" />
                {phase === 'bids' ? (en ? 'Confirm · start playing' : variant === '400' ? 'تأكيد الطلبات · يلا العبوا' : 'تأكيد الطلب · يلا العبوا') : en ? 'Save Round' : 'حفظ الجولة'}
              </button>
            </div>
          </div>
        </div>
      </RoundSheet>

      {matchOver && (
        <div className="mt-4 space-y-2">
          <div className="card text-center font-bold text-[rgb(var(--accent))]">
            {en ? 'Winner' : 'الفائز'}: {match.players[winnerIndex]} ({totals[winnerIndex]})
            <SeriesResult winner={sv.seriesWinner} labels={sv.labels} />
          </div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" onClick={finish}>
              <Flag className="h-4 w-4" /> {sv.finishLabel(en, en ? 'Finish match' : 'إنهاء المباراة')}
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

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-2 text-[11px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">{children}</div>
);

function RegularRoundForm({
  en,
  teams,
  avatarGroups,
  bidderTeam,
  setBidderTeam,
  bidTricks,
  setBidTricks,
  wonTricks,
  setWonTricks,
  phase,
}: {
  phase: 'bids' | 'tricks';
  en: boolean;
  teams: string[];
  avatarGroups: string[][];
  bidderTeam: number;
  setBidderTeam: (value: number) => void;
  bidTricks: number;
  setBidTricks: (value: number) => void;
  wonTricks: string;
  setWonTricks: (value: string) => void;
}) {
  const won = wonTricks === '' ? null : Number(wonTricks);
  const preview = won === null || bidderTeam < 0 || bidTricks < 7 ? null : calcTarneebRound({ bidderTeam, bidTricks, wonTricks: won });
  const made = won !== null && won >= bidTricks;
  const bidderWord = en ? 'Bidding team' : 'الفريق صاحب الطلب';

  return (
    <div className="space-y-4">
      {phase === 'tricks' && bidderTeam >= 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3">
          <div className="flex -space-x-2 rtl:space-x-reverse">
            {(avatarGroups[bidderTeam] || []).map((n, k) => (
              <div key={k} className="rounded-full ring-2 ring-white dark:ring-[#1b1a17]"><PlayerAvatar name={n} size="sm" /></div>
            ))}
          </div>
          <div className="min-w-0 flex-1 truncate text-sm font-extrabold text-slate-800 dark:text-white">{teams[bidderTeam]}</div>
          <span className="shrink-0 rounded-full bg-amber-500 px-3 py-1 text-sm font-black text-white">{en ? `Bid ${bidTricks}` : `طالبين ${bidTricks}`}</span>
        </div>
      )}

      {phase === 'bids' && (<>
      {/* Bidding team */}
      <div>
        <SectionLabel>{bidderWord}</SectionLabel>
        <div className="grid grid-cols-2 gap-2.5">
          {teams.map((team, i) => {
            const active = bidderTeam === i;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setBidderTeam(i)}
                className={
                  'flex flex-col items-center gap-2 rounded-2xl border-2 px-2 py-3 transition active:scale-[0.97] ' +
                  (active
                    ? 'border-amber-500 bg-amber-500/10 shadow-[0_4px_20px_rgba(245,158,11,0.18)]'
                    : 'border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.03]')
                }
              >
                <div className="flex -space-x-2 rtl:space-x-reverse">
                  {(avatarGroups[i] || []).map((n, k) => (
                    <div key={k} className="rounded-full ring-2 ring-white dark:ring-[#1b1a17]">
                      <PlayerAvatar name={n} size="sm" />
                    </div>
                  ))}
                </div>
                <span className={'w-full truncate text-center text-xs font-extrabold ' + (active ? 'text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-slate-300')}>{team}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bid */}
      <div className="rounded-2xl border border-slate-200/70 bg-white p-3 shadow-sm dark:border-white/[0.06] dark:bg-white/[0.03]">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-black text-slate-500 dark:text-slate-400">{en ? 'Bid' : 'الطلب'}</span>
          <span dir="ltr" className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-sm font-black text-amber-600 dark:text-amber-400">{bidTricks || '–'}</span>
        </div>
        <ChipRow values={[7, 8, 9, 10, 11, 12, 13]} value={bidTricks} onPick={setBidTricks} tone="amber" />
      </div>
      </>)}

      {phase === 'tricks' && (<>
      {/* Tricks won */}
      <div className="rounded-2xl border border-slate-200/70 bg-white p-3 shadow-sm dark:border-white/[0.06] dark:bg-white/[0.03]">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-black text-slate-500 dark:text-slate-400">{en ? 'Tricks won by bidding team' : 'لمات صاحب الطلب'}</span>
          <span dir="ltr" className="text-xs font-bold text-slate-400">
            {en ? 'Opponent' : 'الخصم'}: <b className="text-slate-700 dark:text-slate-200">{won === null ? '–' : 13 - won}</b>
          </span>
        </div>
        <ChipRow
          values={Array.from({ length: 14 }, (_, k) => k)}
          value={won}
          onPick={(n) => setWonTricks(won === n ? '' : String(n))}
          tone={made ? 'accent' : 'red'}
        />
      </div>

      {/* Live result */}
      {preview && preview.ok && (
        <div className="grid grid-cols-2 gap-2.5">
          {preview.deltas.map((d, i) => (
            <div
              key={i}
              className={
                'rounded-2xl px-3 py-2 text-center ' +
                (d > 0 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : d < 0 ? 'bg-red-500/10 text-red-500' : 'bg-slate-100 text-slate-400 dark:bg-white/[0.05]')
              }
            >
              <div className="truncate text-[10px] font-bold opacity-70">{teams[i]}</div>
              <div dir="ltr" className="text-xl font-black tabular-nums">{d > 0 ? `+${d}` : d}</div>
            </div>
          ))}
        </div>
      )}
      </>)}
    </div>
  );
}

function Tarneeb400RoundForm({
  en,
  players,
  totals,
  bids,
  setBids,
  tricks,
  setTricks,
  phase,
}: {
  phase: 'bids' | 'tricks';
  en: boolean;
  players: string[];
  totals: number[];
  bids: string[];
  setBids: (value: string[]) => void;
  tricks: string[];
  setTricks: (value: string[]) => void;
}) {
  const minTotal = tarneeb400MinTotalBid(totals);
  const effBid = (i: number) => Math.max(tarneeb400MinBid(totals[i]), Number(bids[i]) || 0);
  const bidTotal = players.reduce((sum, _, i) => sum + effBid(i), 0);
  const tricksTotal = tricks.reduce((sum, trick) => sum + (Number(trick) || 0), 0);
  const tricksLeft = 13 - tricksTotal;
  const bidReady = bidTotal >= minTotal;
  const tricksReady = tricksTotal === 13;

  const setAt = (arr: string[], i: number, v: string) => arr.map((x, k) => (k === i ? v : x));

  return (
    <div className="space-y-3">
      <div className={'grid gap-2 ' + (phase === 'bids' ? 'grid-cols-1' : 'grid-cols-2')}>
        <div className={'rounded-2xl border p-3 text-center ' + (bidReady ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-amber-500/40 bg-amber-500/10')}>
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{en ? 'Bids' : 'الطلبات'}</div>
          <div className="mt-0.5 text-xl font-black tabular-nums text-slate-900 dark:text-white">{bidTotal}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{en ? 'minimum' : 'الأقل'} {minTotal}</div>
        </div>
        {phase === 'tricks' && <div className={'rounded-2xl border p-3 text-center ' + (tricksReady ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-slate-300/70 dark:border-white/10')}>
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{en ? 'Tricks left' : 'اللمات المتبقية'}</div>
          <div className="mt-0.5 text-xl font-black tabular-nums text-slate-900 dark:text-white">{tricksLeft}</div>
          <div dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-400">/ 13</div>
        </div>}
      </div>

      {players.map((player, i) => {
        const minBid = tarneeb400MinBid(totals[i]);
        const cur = effBid(i);
        const t = tricks[i] === '' ? null : Number(tricks[i]);
        const made = t !== null && t >= cur;
        return (
          <div key={i} className="rounded-2xl border border-slate-200/70 bg-white p-3 shadow-sm dark:border-white/[0.06] dark:bg-white/[0.03]">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <PlayerAvatar name={player} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold text-slate-800 dark:text-slate-100">{player}</div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{en ? 'Score' : 'النقاط'}: {totals[i] ?? 0}</div>
                </div>
              </div>
              <span dir="ltr" className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-black text-amber-600 dark:text-amber-400">
                {en ? 'Bid' : 'طلب'} {cur}
              </span>
            </div>
            {phase === 'bids' ? (
              <ChipRow
                values={Array.from({ length: 14 - minBid }, (_, k) => minBid + k)}
                value={cur}
                onPick={(n) => setBids(setAt(bids, i, String(n)))}
                cols={7}
                tone="amber"
              />
            ) : (
              <>
                <ChipRow
                  values={Array.from({ length: 14 }, (_, k) => k)}
                  value={t}
                  onPick={(n) => setTricks(setAt(tricks, i, t === n ? '' : String(n)))}
                  isDisabled={(n) => n > (t ?? 0) + tricksLeft}
                  tone={made ? 'accent' : 'red'}
                />
                {t !== null && (
                  <div className={'mt-2 text-center text-xs font-black ' + (made ? 'text-emerald-500' : 'text-rose-500')}>
                    {made ? (en ? 'Made it ✓' : 'جاب طلبه ✓') : en ? 'Fell short' : 'ما جاب طلبه'}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
