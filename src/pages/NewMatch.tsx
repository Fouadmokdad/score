import { useNavigate, useParams } from 'react-router-dom';
import { newSeriesId } from '../logic/series';
import { Layout } from '../components/Layout';
import { PlayerSetup } from '../components/PlayerSetup';
import { type GameKind } from '../types';
import { useMatches } from '../store/matches';
import { useState } from 'react';
import { copy, gameText } from '../i18n';
import { useSettings } from '../store/settings';
import { TARNEEB_DEFAULT_TARGET, TARNEEB_TARGETS } from '../logic/tarneeb';
import { LIKHA_TEAM_GROUPS } from '../logic/likha';

const COUNT: Record<GameKind, number> = {
  likha: 4,
  'hand-solo': 2,
  'hand-partners': 4,
  trix: 4,
  'trix-solo': 4,
  'trix-partners': 4,
  complex: 4,
  'complex-solo': 4,
  'complex-partners': 4,
  tarneeb: 4,
  'tarneeb-400': 4,
};

export default function NewMatch() {
  const { kind } = useParams<{ kind: GameKind }>();
  const navigate = useNavigate();
  const { createMatch } = useMatches();
  const { language } = useSettings();
  const t = copy[language];
  const isPartners = kind === 'hand-partners' || kind === 'tarneeb';
  const isFourSeatPartnership = kind === 'trix-partners' || kind === 'complex-partners' || kind === 'tarneeb-400';
  const isLikha = kind === 'likha';
  const isHandSolo = kind === 'hand-solo';
  const isTarneeb = kind === 'tarneeb';

  const [target, setTarget] = useState(101);
  const [tarneebTarget, setTarneebTarget] = useState<number>(TARNEEB_DEFAULT_TARGET);
  const [handSoloPlayers, setHandSoloPlayers] = useState(2);
  const [likhaTeams, setLikhaTeams] = useState(true);
  const [bestOf, setBestOf] = useState(0);

  const seriesPicker = (
    <div>
      <label className="label">{language === 'ar' ? 'عدد الألعاب (بارتي)' : 'Series (best of)'}</label>
      <div className="grid grid-cols-3 gap-2">
        {[0, 3, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={
              'rounded-xl border px-3 py-2.5 text-sm font-bold ' +
              (bestOf === n
                ? 'border-[rgb(var(--accent))] bg-[rgb(var(--accent))] text-white'
                : 'border-black/[0.08] dark:border-slate-700')
            }
            onClick={() => setBestOf(n)}
          >
            {n === 0 ? (language === 'ar' ? 'لعبة وحدة' : 'Single game') : language === 'ar' ? `${n} ألعاب` : `Best of ${n}`}
          </button>
        ))}
      </div>
      {bestOf > 0 && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {language === 'ar'
            ? `أول ${isLikha || isPartners || isFourSeatPartnership ? 'فريق' : 'واحد'} بيربح ${Math.ceil(bestOf / 2)} ألعاب بياخد البارتي`
            : `First ${isLikha || isPartners || isFourSeatPartnership ? 'team' : 'player'} to win ${Math.ceil(bestOf / 2)} games takes the series`}
        </p>
      )}
    </div>
  );

  if (!kind || !(kind in COUNT)) {
    return (
      <Layout back title={t.newMatch}>
        <div className="card">{t.unknownGame}</div>
      </Layout>
    );
  }

  return (
    <Layout back title={`${t.newMatch} • ${gameText[language].labels[kind]}`}>
      <PlayerSetup
        teamGroups={isLikha && likhaTeams ? LIKHA_TEAM_GROUPS : undefined}
        teamNames={isLikha && likhaTeams ? (language === 'ar' ? ['الفريق A', 'الفريق B'] : ['Team A', 'Team B']) : undefined}
        count={isHandSolo ? handSoloPlayers : COUNT[kind]}
        labels={
          isPartners || isFourSeatPartnership
            ? language === 'ar'
              ? ['الفريق 1 - لاعب 1', 'الفريق 2 - لاعب 1', 'الفريق 1 - لاعب 2', 'الفريق 2 - لاعب 2']
              : ['Team 1 - Player 1', 'Team 2 - Player 1', 'Team 1 - Player 2', 'Team 2 - Player 2']
            : undefined
        }
        extra={
          <div className="space-y-4">
          {isLikha ? (
            <div className="space-y-4">
              <div>
                <label className="label">{t.target}</label>
                <input
                  type="number"
                  className="input"
                  value={target}
                  onChange={(e) => setTarget(Number(e.target.value))}
                />
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={likhaTeams}
                onClick={() => {
                  setLikhaTeams((v) => !v);
                  setBestOf(0);
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-black/[0.06] bg-white/80 px-4 py-3 text-start dark:border-white/[0.06] dark:bg-white/[0.02]"
              >
                <span>
                  <span className="block text-sm font-extrabold">{language === 'ar' ? 'لعب فرق (2 ضد 2)' : 'Teams (2 vs 2)'}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {language === 'ar' ? 'اللاعب يلي يوصل للحد بيخسّر فريقو' : 'The player who hits the limit loses for his team'}
                  </span>
                </span>
                <span className={'relative h-7 w-12 shrink-0 rounded-full transition ' + (likhaTeams ? 'bg-[rgb(var(--accent))]' : 'bg-slate-300 dark:bg-white/15')}>
                  <span className={'absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ' + (likhaTeams ? 'start-6' : 'start-1')} />
                </span>
              </button>

              {likhaTeams && seriesPicker}
            </div>
          ) : isTarneeb ? (
            <div>
              <label className="label">{language === 'ar' ? 'هدف المباراة' : 'Match target'}</label>
              <div className="grid grid-cols-3 gap-2">
                {TARNEEB_TARGETS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={
                      'rounded-xl border px-3 py-2 text-sm font-bold ' +
                      (tarneebTarget === value
                        ? 'border-[rgb(var(--accent))] bg-[rgb(var(--accent))] text-white'
                        : 'border-black/[0.08] dark:border-slate-700')
                    }
                    onClick={() => setTarneebTarget(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          ) : isHandSolo ? (
            <div>
              <label className="label">{language === 'ar' ? 'عدد اللاعبين' : 'Player count'}</label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {[2, 3, 4, 5, 6].map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={
                      'rounded-xl border px-3 py-2 text-sm font-bold ' +
                      (handSoloPlayers === count
                        ? 'border-[rgb(var(--accent))] bg-[rgb(var(--accent))] text-white'
                        : 'border-black/[0.08] dark:border-slate-700')
                    }
                    onClick={() => setHandSoloPlayers(count)}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {!isLikha && seriesPicker}
          </div>
        }
        onSubmit={(names) => {
          let players = names;
          let teams: number | undefined;
          if (isPartners) {
            // teams: [Team1, Team2] from positions [0,2] and [1,3]
            players = [`${names[0]} ${language === 'ar' ? 'و' : '&'} ${names[2]}`, `${names[1]} ${language === 'ar' ? 'و' : '&'} ${names[3]}`];
            teams = 2;
          }
          const id = createMatch({
            kind,
            players,
            teams,
            config: isLikha
              ? {
                  target,
                  originalNames: names,
                  ...(likhaTeams ? { likhaTeams: true } : {}),
                  ...(likhaTeams && bestOf > 0
                    ? { series: { id: newSeriesId(), bestOf, game: 1 } }
                    : {}),
                }
              : {
                  ...(isTarneeb
                    ? { target: tarneebTarget, originalNames: names }
                    : isHandSolo
                      ? { playerCount: handSoloPlayers, originalNames: names }
                      : { originalNames: names, partnership: isFourSeatPartnership }),
                  ...(bestOf > 0 ? { series: { id: newSeriesId(), bestOf, game: 1 } } : {}),
                },
          });
          navigate(`/match/${id}/${kind}`);
        }}
      />
    </Layout>
  );
}
