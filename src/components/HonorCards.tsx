import { PlayerAvatar } from './PlayerAvatar';
import type { HonorCard, HonorPick } from '../logic/trix';
import { emptyHonorPick } from '../logic/trix';

const RED = (s: string) => s === '♥' || s === '♦';

function MiniCard({ card, doubled }: { card: HonorCard; doubled: boolean }) {
  const red = RED(card.suit);
  return (
    <div className="relative shrink-0">
      <div
        className={
          'flex h-[58px] w-[42px] flex-col items-center justify-center rounded-lg bg-gradient-to-b from-white to-slate-100 shadow-md ring-1 ring-black/10 ' +
          (red ? 'text-red-600' : 'text-slate-900')
        }
      >
        <span className="font-serif text-xl font-black leading-none">{card.rank}</span>
        <span className="text-lg leading-none">{card.suit}</span>
      </div>
      {doubled && (
        <span className="absolute -end-2 -top-2 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white shadow ring-2 ring-white dark:ring-[#1b1a17]">
          ×2
        </span>
      )}
    </div>
  );
}

function PeoplePick({
  players,
  value,
  onPick,
  tone,
}: {
  players: string[];
  value: number | null;
  onPick: (i: number) => void;
  tone: 'red' | 'amber';
}) {
  const on = tone === 'red' ? 'bg-rose-500/12 ring-2 ring-rose-500' : 'bg-amber-500/12 ring-2 ring-amber-500';
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {players.map((p, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onPick(i)}
          className={
            'flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-1.5 transition active:scale-95 ' +
            (value === i ? on : 'bg-black/[0.03] dark:bg-white/[0.04]') +
            (value !== null && value !== i ? ' opacity-45' : '')
          }
        >
          <PlayerAvatar name={p} size="sm" />
          <span className="w-full truncate text-center text-[10px] font-bold text-slate-600 dark:text-slate-300">{p}</span>
        </button>
      ))}
    </div>
  );
}

/** King of hearts / queens: who took each card, and whether it was doubled (and by whom). */
export function HonorCards({
  en,
  players,
  cards,
  picks,
  onChange,
  partners,
}: {
  en: boolean;
  players: string[];
  cards: HonorCard[];
  picks: Record<string, HonorPick>;
  onChange: (next: Record<string, HonorPick>) => void;
  partners: boolean;
}) {
  const set = (id: string, patch: Partial<HonorPick>) => onChange({ ...picks, [id]: { ...(picks[id] ?? emptyHonorPick()), ...patch } });
  const sameTeam = (a: number, b: number) => (partners ? a % 2 === b % 2 : a === b);

  return (
    <div className="space-y-2.5">
      {cards.map((c) => {
        const p = picks[c.id] ?? emptyHonorPick();
        const lose = p.doubled ? c.points * 2 : c.points;
        const bonus = p.doubled && p.doubler !== null && p.taker !== null && !sameTeam(p.doubler, p.taker);
        return (
          <div
            key={c.id}
            className={
              'rounded-2xl border p-3 transition ' +
              (p.doubled
                ? 'border-amber-500/50 bg-amber-500/[0.06]'
                : 'border-slate-200/70 bg-white dark:border-white/[0.06] dark:bg-white/[0.03]')
            }
          >
            <div className="mb-2.5 flex items-center gap-3">
              <MiniCard card={c} doubled={p.doubled} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-black text-slate-800 dark:text-white">
                  {c.rank === 'K' ? (en ? 'King of hearts' : 'شيخ الكبّة') : en ? `Queen ${c.suit}` : `بنت ${c.suit}`}
                </div>
                <div className="text-[11px] font-bold">
                  <span dir="ltr" className="text-rose-500">-{lose}</span>
                  {bonus && <span dir="ltr" className="ms-1.5 text-emerald-500">+{c.points}</span>}
                </div>
              </div>
              {/* Normal / doubled switch */}
              <div className="flex shrink-0 rounded-xl bg-black/[0.05] p-0.5 dark:bg-white/[0.06]">
                {[false, true].map((d) => (
                  <button
                    key={String(d)}
                    type="button"
                    onClick={() => set(c.id, { doubled: d, doubler: d ? p.doubler : null })}
                    className={
                      'rounded-[10px] px-2.5 py-1.5 text-xs font-black transition ' +
                      (p.doubled === d
                        ? d
                          ? 'bg-amber-500 text-white shadow'
                          : 'bg-white text-slate-800 shadow dark:bg-white/15 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400')
                    }
                  >
                    {d ? (en ? 'Double' : 'دبل ×2') : en ? 'Normal' : 'عادي'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-1.5 text-[11px] font-extrabold text-slate-500 dark:text-slate-400">{en ? 'Taken by' : 'مين أكلها؟'}</div>
            <PeoplePick players={players} value={p.taker} onPick={(i) => set(c.id, { taker: i })} tone="red" />

            {p.doubled && (
              <>
                <div className="mb-1.5 mt-2.5 text-[11px] font-extrabold text-amber-600 dark:text-amber-400">{en ? 'Doubled by' : 'مين دبّلها؟'}</div>
                <PeoplePick players={players} value={p.doubler} onPick={(i) => set(c.id, { doubler: i })} tone="amber" />
              </>
            )}
          </div>
        );
      })}
      <p className="text-center text-[10px] font-semibold text-slate-400">
        {en
          ? 'Doubled: the taker loses double, the doubler gains the card value (not if they or their partner took it).'
          : 'المدبّل: يلي بياكلها بيخسر الضعف، ويلي دبّلها بياخد قيمتها (إلا إذا أكلها هو أو شريكه).'}
      </p>
    </div>
  );
}
