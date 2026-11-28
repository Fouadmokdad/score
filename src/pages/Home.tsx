import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layout } from '../components/Layout';
import { type GameKind } from '../types';
import { useMatches, computeTotals } from '../store/matches';
import { Spade, User, Users, Layers, Crown, Heart, Trash2, ChevronLeft, Gem, Play, History as HistoryIcon, Trophy } from 'lucide-react';
import { copy, gameText } from '../i18n';
import { useSettings } from '../store/settings';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { gameWinnerOf, seriesSides } from '../logic/series';
import { useConfirm } from '../components/ConfirmDialog';
import { CountUp } from '../components/CountUp';

const ICONS: Record<GameKind, React.ReactNode> = {
  likha: <Spade className="h-7 w-7 drop-shadow-sm" />,
  'hand-solo': <Heart className="h-7 w-7 drop-shadow-sm" />,
  'hand-partners': <Users className="h-7 w-7 drop-shadow-sm" />,
  trix: <Crown className="h-7 w-7 drop-shadow-sm" />,
  'trix-solo': <Crown className="h-7 w-7 drop-shadow-sm" />,
  'trix-partners': <Crown className="h-7 w-7 drop-shadow-sm" />,
  complex: <Layers className="h-7 w-7 drop-shadow-sm" />,
  'complex-solo': <Layers className="h-7 w-7 drop-shadow-sm" />,
  'complex-partners': <Layers className="h-7 w-7 drop-shadow-sm" />,
  tarneeb: <Gem className="h-7 w-7 drop-shadow-sm" />,
  'tarneeb-400': <Spade className="h-7 w-7 drop-shadow-sm" />,
};

const GRADIENTS: Record<GameKind, string> = {
  likha: 'from-[#6366f1] to-[#a855f7]',
  'hand-solo': 'from-[#f43f5e] to-[#fb923c]',
  'hand-partners': 'from-[#f59e0b] to-[#ef4444]',
  trix: 'from-[#0ea5e9] to-[#2563eb]',
  'trix-solo': 'from-[#b91c1c] to-[#ef4444]',
  'trix-partners': 'from-[#991b1b] to-[#dc2626]',
  complex: 'from-[#10b981] to-[#0d9488]',
  'complex-solo': 'from-[#991b1b] to-[#ef4444]',
  'complex-partners': 'from-[#7f1d1d] to-[#dc2626]',
  tarneeb: 'from-[#7c3aed] to-[#db2777]',
  'tarneeb-400': 'from-[#0891b2] to-[#16a34a]',
};

interface GameMode { kind: GameKind; ar: string; en: string; hintAr: string; hintEn: string; icon: React.ReactNode }
interface GameFamily { id: string; ar: string; en: string; image: string; modes: GameMode[] }

const SOLO = (kind: GameKind): GameMode => ({ kind, ar: 'فردي', en: 'Solo', hintAr: 'كل واحد لحالو', hintEn: 'Every player alone', icon: <User className="h-5 w-5" /> });
const PARTNERS = (kind: GameKind): GameMode => ({ kind, ar: 'شراكة', en: 'Partners', hintAr: 'فريقين 2 ضد 2', hintEn: 'Two teams, 2 vs 2', icon: <Users className="h-5 w-5" /> });

/** One card per game; games with more than one mode ask which one on tap. */
const FAMILIES: GameFamily[] = [
  { id: 'likha', ar: 'ليخة', en: 'Likha', image: 'games/cards/likha.jpg', modes: [{ kind: 'likha', ar: 'ليخة', en: 'Likha', hintAr: '', hintEn: '', icon: <Spade className="h-5 w-5" /> }] },
  { id: 'trix', ar: 'تركس', en: 'Trix', image: 'games/cards/trix.jpg', modes: [SOLO('trix-solo'), PARTNERS('trix-partners')] },
  { id: 'complex', ar: 'كومبلكس', en: 'Complex', image: 'games/cards/complex.jpg', modes: [SOLO('complex-solo'), PARTNERS('complex-partners')] },
  { id: 'hand', ar: 'هند', en: 'Hand', image: 'games/cards/hand.jpg', modes: [SOLO('hand-solo'), PARTNERS('hand-partners')] },
  { id: 'tarneeb', ar: 'طرنيب', en: 'Tarneeb', image: 'games/cards/tarneeb.jpg', modes: [{ kind: 'tarneeb', ar: 'طرنيب', en: 'Tarneeb', hintAr: '', hintEn: '', icon: <Gem className="h-5 w-5" /> }] },
  { id: 'tarneeb-400', ar: '400', en: '400', image: 'games/cards/tarneeb400.jpg', modes: [{ kind: 'tarneeb-400', ar: '400', en: '400', hintAr: '', hintEn: '', icon: <Crown className="h-5 w-5" /> }] },
];

export default function Home() {
  const navigate = useNavigate();
  const { matches, deleteMatch } = useMatches();
  const { language } = useSettings();
  const confirm = useConfirm();
  const t = copy[language];
  const en = language === 'en';
  const [chooser, setChooser] = useState<GameFamily | null>(null);
  const ongoing = matches.filter((m) => !m.finished).slice(0, 5);
  const recent = matches.filter((m) => m.finished).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
  const finishedCount = matches.filter((m) => m.finished).length;

  useEffect(() => {
    if (ongoing.length === 1 && !sessionStorage.getItem('auto_resumed')) {
      sessionStorage.setItem('auto_resumed', 'true');
      const m = ongoing[0];
      navigate(`/match/${m.id}/${m.kind}`);
    }
  }, [ongoing, navigate]);

  const fmtDate = (ts: number) =>
    new Date(ts).toLocaleDateString(en ? 'en-US' : 'ar-SY-u-nu-latn', { day: 'numeric', month: 'short' });

  const sectionTitle = (text: string, action?: React.ReactNode) => (
    <div className="mb-2.5 flex items-center justify-between px-1">
      <h2 className="text-[13px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">{text}</h2>
      {action}
    </div>
  );

  return (
    <Layout title={t.appName}>
      {/* Compact hero with live numbers */}
      <section className="hero-card relative mb-5 overflow-hidden rounded-3xl p-4 text-white shadow-sm">
        <div className="pointer-events-none absolute -right-3 -top-5 rotate-12 select-none text-[84px] font-black text-white/[0.05]">♠</div>
        <div className="pointer-events-none absolute -bottom-4 left-1 -rotate-12 select-none text-[64px] font-black text-white/[0.05]">♥</div>
        <div className="relative">
          <h2 className="text-lg font-black tracking-tight">{t.professionalTitle}</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { label: en ? 'Matches' : 'المباريات', value: matches.length },
              { label: en ? 'Live' : 'جارية', value: ongoing.length },
              { label: en ? 'Finished' : 'منتهية', value: finishedCount },
            ].map((x) => (
              <div key={x.label} className="rounded-2xl border border-white/10 bg-white/10 px-2 py-2 text-center backdrop-blur">
                <div dir="ltr" className="text-xl font-black leading-none"><CountUp value={x.value} /></div>
                <div className="mt-1 text-[10px] font-bold text-white/75">{x.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Continue playing */}
      {ongoing.length > 0 && (
        <section className="mb-6">
          {sectionTitle(t.ongoingMatches)}
          <div className="space-y-2.5">
            {ongoing.map((m) => {
              const totals = computeTotals(m);
              const names: string[] = m.config?.originalNames?.length ? m.config.originalNames.slice(0, 4) : m.players.flatMap((p) => p.split(/ و | & /)).slice(0, 4);
              const series = m.config?.series as { game: number; bestOf: number } | undefined;
              return (
                <Link
                  key={m.id}
                  to={`/match/${m.id}/${m.kind}`}
                  className="group relative flex overflow-hidden rounded-2xl border border-black/[0.05] bg-white/95 shadow-sm transition active:scale-[0.99] dark:border-white/[0.06] dark:bg-[#1a1915]"
                >
                  <div className={'w-1.5 shrink-0 bg-gradient-to-b ' + GRADIENTS[m.kind]} />
                  <div className="min-w-0 flex-1 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={'shrink-0 rounded-full bg-gradient-to-br px-3 py-1 text-[11px] font-black text-white ' + GRADIENTS[m.kind]}>
                          {gameText[language].labels[m.kind]}
                        </span>
                        {series && (
                          <span className="truncate text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {en ? `Game ${series.game} · Bo${series.bestOf}` : `لعبة ${series.game} · أفضل ${series.bestOf}`}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-[10px] font-semibold text-slate-400">{fmtDate(m.createdAt)}</span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="flex -space-x-2 rtl:space-x-reverse">
                        {names.map((n, i) => (
                          <div key={`${n}-${i}`} className="rounded-full ring-2 ring-white dark:ring-[#1a1915]">
                            <PlayerAvatar name={n} size="sm" />
                          </div>
                        ))}
                      </div>
                      <div dir="ltr" className="flex min-w-0 items-center gap-1.5">
                        {totals.slice(0, 4).map((tot, i) => (
                          <span
                            key={i}
                            className={'rounded-lg px-2 py-1 text-xs font-black tabular-nums ' + (tot < 0 ? 'bg-red-500/10 text-red-500' : 'bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200')}
                          >
                            {tot}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-xs font-black text-[rgb(var(--accent))] dark:text-[rgb(var(--accent-dark))]">
                        <Play className="h-3.5 w-3.5 fill-current" /> {en ? 'Continue' : 'تابع اللعب'}
                        <span className="font-semibold text-slate-400">· {en ? 'Round' : 'جولة'} {m.rounds.length + 1}</span>
                      </span>
                      <button
                        onClick={async (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const ok = await confirm({
                            title: en ? 'Delete match?' : 'حذف المباراة؟',
                            message: en
                              ? 'This match and all of its rounds will be permanently removed.'
                              : 'سيتم حذف المباراة وكل جولاتها بشكل نهائي.',
                            confirmText: en ? 'Delete' : 'حذف',
                            cancelText: en ? 'Cancel' : 'إلغاء',
                            tone: 'danger',
                          });
                          if (ok) deleteMatch(m.id);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500/10 text-red-500 transition hover:bg-red-500 hover:text-white"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* New game — always one tap away */}
      <section className="mb-6">
        {sectionTitle(en ? 'Start a new game' : 'ابدأ لعبة جديدة')}
        <div className="grid grid-cols-2 gap-2.5">
          {FAMILIES.map((f, i) => (
            <motion.button
              key={f.id}
              type="button"
              onClick={() => (f.modes.length === 1 ? navigate(`/new/${f.modes[0].kind}`) : setChooser(f))}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.25 }}
              whileTap={{ scale: 0.97 }}
              className={
                'group relative overflow-hidden rounded-[1.35rem] text-start shadow-lg ring-1 ring-white/10 ' +
                (i === FAMILIES.length - 1 && FAMILIES.length % 2 === 1 ? 'col-span-2 aspect-[2.4/1]' : 'aspect-[1.45/1]')
              }
            >
              <img src={f.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-active:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
                <span className="text-lg font-black leading-none text-white drop-shadow-md">{en ? f.en : f.ar}</span>
                {f.modes.length > 1 && (
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-sm">
                    {f.modes.map((m) => (en ? m.en : m.ar)).join(' · ')}
                  </span>
                )}
              </div>
            </motion.button>
          ))}
        </div>

        {/* Mode chooser (solo / partners, regular / 400) */}
        {chooser && (
          <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 px-3 pb-4 backdrop-blur-sm" onClick={() => setChooser(null)}>
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.22 }}
              className="sheet-panel w-full max-w-md overflow-hidden rounded-[1.75rem] bg-white shadow-2xl dark:bg-[#1c1b18]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative h-28">
                <img src={chooser.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/10" />
                <div className="absolute bottom-3 start-4 text-2xl font-black text-white drop-shadow">{en ? chooser.en : chooser.ar}</div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 p-3">
                {chooser.modes.map((m) => (
                  <button
                    key={m.kind}
                    type="button"
                    onClick={() => { setChooser(null); navigate(`/new/${m.kind}`); }}
                    className="flex flex-col items-center gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.03] px-2 py-4 transition active:scale-95 dark:border-white/[0.08] dark:bg-white/[0.04]"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full text-white" style={{ background: 'var(--accent-swatch)' }}>
                      {m.icon}
                    </span>
                    <span className="text-base font-black text-slate-800 dark:text-white">{en ? m.en : m.ar}</span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{en ? m.hintEn : m.hintAr}</span>
                  </button>
                ))}
              </div>
              <button className="w-full pb-4 pt-1 text-sm font-bold text-slate-400" onClick={() => setChooser(null)}>
                {en ? 'Cancel' : 'إلغاء'}
              </button>
            </motion.div>
          </div>
        )}
      </section>

      {/* Recently finished */}
      {recent.length > 0 && (
        <section className="mb-6">
          {sectionTitle(
            en ? 'Recently finished' : 'انتهت مؤخراً',
            <Link to="/history" className="inline-flex items-center gap-0.5 text-xs font-bold text-[rgb(var(--accent))] dark:text-[rgb(var(--accent-dark))]">
              {en ? 'All' : 'الكل'} <ChevronLeft className="h-3.5 w-3.5" />
            </Link>,
          )}
          <div className="overflow-hidden rounded-2xl border border-black/[0.05] bg-white/95 shadow-sm dark:border-white/[0.06] dark:bg-[#1a1915]">
            {recent.map((m, i) => {
              const w = gameWinnerOf(m);
              const winnerName = w !== undefined ? seriesSides(m, en).labels[w] : undefined;
              return (
                <Link
                  key={m.id}
                  to={`/match/${m.id}/${m.kind}`}
                  className={'flex items-center justify-between gap-3 px-3.5 py-3 transition active:bg-black/[0.03] dark:active:bg-white/[0.04] ' + (i > 0 ? 'border-t border-black/[0.05] dark:border-white/[0.06]' : '')}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={'h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b ' + GRADIENTS[m.kind]} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-slate-800 dark:text-slate-100">{gameText[language].labels[m.kind]}</div>
                      <div className="text-[11px] font-semibold text-slate-400">{fmtDate(m.updatedAt)} · {m.rounds.length} {en ? 'rounds' : 'جولات'}</div>
                    </div>
                  </div>
                  {winnerName && (
                    <span className="inline-flex max-w-[45%] shrink-0 items-center gap-1 truncate rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-black text-amber-600 dark:text-amber-400">
                      <Trophy className="h-3 w-3 shrink-0" />
                      <span className="truncate">{winnerName}</span>
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {matches.length === 0 && (
        <p className="mb-6 px-2 text-center text-xs font-medium text-slate-400">
          <HistoryIcon className="mb-1 inline h-4 w-4" /> {en ? 'Pick a game above — your matches will appear here.' : 'اختر لعبة من فوق، ومبارياتك رح تظهر هون.'}
        </p>
      )}
    </Layout>
  );
}
