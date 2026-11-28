import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil } from 'lucide-react';
import { copy } from '../i18n';
import { useSavedPlayers, AVATARS } from '../store/players';
import { useSettings } from '../store/settings';
import { PlayerAvatar } from './PlayerAvatar';
import { AvatarPickerModal } from './AvatarPickerModal';

interface Props {
  count: number;
  initial?: string[];
  labels?: string[];
  onSubmit: (names: string[]) => void;
  submitLabel?: string;
  extra?: React.ReactNode;
  /** Seat indexes of each team (default: partners layout 0,2 vs 1,3) */
  teamGroups?: number[][];
  teamNames?: [string, string];
}

export function PlayerSetup({ count, initial, labels, onSubmit, submitLabel, extra, teamGroups, teamNames }: Props) {
  const { language } = useSettings();
  const t = copy[language];
  const en = language === 'en';
  const { players, addPlayer, addPlayers, removePlayer, updatePlayer } = useSavedPlayers();
  const [activeSlot, setActiveSlot] = useState(0);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [avatarPickerFor, setAvatarPickerFor] = useState<string | null>(null);
  const [newPlayer, setNewPlayer] = useState('');
  const [names, setNames] = useState<string[]>(initial ?? Array.from({ length: count }, () => ''));

  useEffect(() => {
    if (initial) return;
    setNames((current) => Array.from({ length: count }, (_, i) => current[i] ?? ''));
    setActiveSlot((slot) => Math.min(slot, count - 1));
  }, [count, initial]);

  const setAt = (i: number, v: string) => {
    const next = [...names];
    next[i] = v;
    setNames(next);
    setPickerSlot(null);
  };

  /** Tap a saved player: fill the selected seat if empty, else the next empty seat. Tap again to take them out. */
  const quickPick = (name: string) => {
    const lower = name.trim().toLowerCase();
    const seat = names.findIndex((n) => n?.trim().toLowerCase() === lower);
    if (seat !== -1) {
      setAt(seat, '');
      setActiveSlot(seat);
      return;
    }
    const target = !names[activeSlot]?.trim() ? activeSlot : names.findIndex((n) => !n?.trim());
    if (target === -1) return;
    setAt(target, name);
    const nextEmpty = names.findIndex((n, i) => i !== target && !n?.trim());
    if (nextEmpty !== -1) setActiveSlot(nextEmpty);
  };

  const fallbackName = (i: number) => `${t.player} ${i + 1}`;
  const saveNewPlayer = () => {
    const trimmed = newPlayer.trim();
    if (!trimmed) return;
    addPlayer(trimmed);
    setNewPlayer('');
  };

  /** Check if we're in partners mode (4 players with team labels) */
  const isPartners = (labels || teamGroups) && count === 4;

  /** Group players by team for partners mode */
  const renderPlayerRow = (index: number) => {
    const isActive = activeSlot === index;
    return (
      <div key={index} className="space-y-1.5">
        {/* Player row */}
        <div
          className={
            'flex items-center gap-2.5 rounded-2xl border px-2.5 py-1.5 transition-all duration-300 cursor-pointer ' +
            (isActive
              ? 'border-[rgb(var(--accent))] bg-[rgba(var(--accent),0.08)] shadow-[0_0_15px_rgba(var(--accent),0.12)] ring-1 ring-[rgb(var(--accent))] dark:bg-[rgba(var(--accent),0.04)] dark:shadow-[0_0_20px_rgba(var(--accent),0.08)]'
              : 'border-black/[0.05] bg-white/90 dark:border-white/[0.05] dark:bg-white/[0.02] hover:bg-black/[0.02] dark:hover:bg-white/[0.03] hover:border-black/[0.08] dark:hover:border-white/[0.08]')
          }
          onClick={() => setActiveSlot(index)}
        >
          {/* + button (left side / start) */}
          <button
            type="button"
            className={
              'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 active:scale-95 ' +
              (isActive
                ? 'border-[rgb(var(--accent))] bg-[rgba(var(--accent),0.12)] text-[rgb(var(--accent))] shadow-[0_2px_8px_rgba(var(--accent),0.08)]'
                : 'border-black/[0.06] bg-white/80 text-slate-500 hover:border-[rgb(var(--accent))] hover:text-[rgb(var(--accent))] hover:bg-[rgba(var(--accent),0.05)] dark:border-white/[0.08] dark:bg-white/[0.01] dark:text-slate-500 dark:hover:bg-white/[0.04]')
            }
            onClick={(e) => {
              e.stopPropagation();
              setActiveSlot(index);
              setPickerSlot((slot) => (slot === index ? null : index));
            }}
            aria-label={t.savedPlayers}
          >
            <Plus className={`h-4 w-4 transition-transform duration-300 ${pickerSlot === index ? 'rotate-45 text-red-500 dark:text-red-400' : ''}`} />
          </button>

          {/* Input */}
          <div className="min-w-0 flex-1">
            <input
              className="w-full bg-transparent text-base font-semibold outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
              value={names[index] ?? ''}
              onChange={(e) => setAt(index, e.target.value)}
              onFocus={() => setActiveSlot(index)}
              placeholder={`${t.playerName} ${index + 1}`}
            />
          </div>

          {/* Avatar (right side / end) */}
          <button
            type="button"
            className="group relative cursor-pointer overflow-hidden rounded-full transition-transform hover:scale-105 active:scale-95"
            onClick={(e) => {
              e.stopPropagation();
              const nameToEdit = names[index]?.trim() || fallbackName(index);
              addPlayer(nameToEdit); // Ensure it's in the store so it can be edited
              setAvatarPickerFor(nameToEdit);
            }}
          >
            <PlayerAvatar name={names[index]?.trim() || fallbackName(index)} size="md" />
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
              <Pencil className="h-4 w-4 text-white" />
            </div>
          </button>
        </div>

        {/* Inline saved-players picker */}
        {pickerSlot === index && (() => {
          // Filter out players already selected in other slots
          const takenNames = new Set(
            names
              .filter((_, i) => i !== index)
              .map((n) => n?.trim().toLowerCase() || '')
              .filter(Boolean)
          );
          const available = players.filter((p) => !takenNames.has(p.name.trim().toLowerCase()));
          return (
            <div className="animate-in slide-in-from-top-2 rounded-2xl p-2.5 glass-modal">
              {available.length === 0 ? (
                <div className="px-2 py-2 text-center text-xs text-slate-500">{t.noSavedPlayers}</div>
              ) : (
                <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
                  {available.map((player) => (
                    <button
                      key={player.name}
                      type="button"
                      className="group inline-flex max-w-full items-center gap-2 rounded-full border border-black/[0.05] bg-white/90 dark:border-white/[0.05] dark:bg-white/[0.01] px-3.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-300 transition-all duration-200 hover:border-[rgba(var(--accent),0.4)] hover:bg-[rgba(var(--accent),0.06)] hover:text-[rgb(var(--accent))] hover:scale-[1.02] active:scale-[0.98]"
                      onClick={() => setAt(index, player.name)}
                    >
                      <PlayerAvatar name={player.name} size="sm" />
                      <span className="truncate">{player.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </div>
    );
  };

  /** Render players — with team grouping for partners, or flat list */
  const renderPlayers = () => {
    if (isPartners) {
      // Partners layout: Team 1 (indices 0, 2) and Team 2 (indices 1, 3)
      const team1 = teamGroups?.[0] ?? [0, 2];
      const team2 = teamGroups?.[1] ?? [1, 3];
      return (
        <div className="space-y-4">
          {/* Team 1 */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-slate-200/80 dark:to-white/[0.06]" />
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 flex items-center gap-1.5 shrink-0">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[rgb(var(--accent))] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[rgb(var(--accent))]"></span>
                </span>
                {teamNames?.[0] ?? (en ? 'Team 1' : 'الفريق الأول')}
              </h3>
              <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-slate-200/80 dark:to-white/[0.06]" />
            </div>
            {team1.map((i) => renderPlayerRow(i))}
          </div>

          {/* Team 2 */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-slate-200/80 dark:to-white/[0.06]" />
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 flex items-center gap-1.5 shrink-0">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[rgb(var(--accent))] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[rgb(var(--accent))]"></span>
                </span>
                {teamNames?.[1] ?? (en ? 'Team 2' : 'الفريق الثاني')}
              </h3>
              <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-slate-200/80 dark:to-white/[0.06]" />
            </div>
            {team2.map((i) => renderPlayerRow(i))}
          </div>
        </div>
      );
    }

    // Default: flat list
    return (
      <div className="space-y-2">
        {Array.from({ length: count }).map((_, i) => renderPlayerRow(i))}
      </div>
    );
  };

  return (
    <div className="grid gap-3 sm:gap-4">
      <div className="card space-y-5">
        <div>
          <h2 className="text-center text-2xl font-extrabold sm:text-start sm:text-xl">{t.players}</h2>
          <p className="mt-1 text-center text-sm text-slate-500 dark:text-slate-400 sm:text-start">{t.savedPlayersHint}</p>
        </div>

        {renderPlayers()}

        {/* Quick pick: tap a face to drop that player into the next empty seat */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">{en ? 'Quick pick' : 'اختيار سريع'}</span>
            <Link to="/players" className="text-[11px] font-bold" style={{ color: 'var(--accent-swatch)' }}>
              {en ? 'Manage players' : 'إدارة اللاعبين'}
            </Link>
          </div>
          {players.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/[0.08] p-3 text-center text-xs text-slate-400 dark:border-white/[0.08]">
              {en ? 'Type names above — they get saved for next time.' : 'اكتب الأسامي فوق، بينحفظوا للمرة الجاية.'}
            </div>
          ) : (
            <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 scrollbar-none">
              {players.map((player) => {
                const seat = names.findIndex((n) => n?.trim().toLowerCase() === player.name.trim().toLowerCase());
                const taken = seat !== -1;
                return (
                  <button
                    key={player.name}
                    type="button"
                    onClick={() => quickPick(player.name)}
                    className={'flex w-16 shrink-0 flex-col items-center gap-1 rounded-2xl py-1.5 transition active:scale-95 ' + (taken ? 'opacity-35' : '')}
                  >
                    <span className="relative">
                      <PlayerAvatar name={player.name} size="md" />
                      {taken && (
                        <span className="absolute -bottom-0.5 -end-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[9px] font-black text-white">
                          {seat + 1}
                        </span>
                      )}
                    </span>
                    <span className="w-full truncate text-center text-[10px] font-bold text-slate-600 dark:text-slate-300">{player.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {extra}
        <button
          className="btn-primary w-full py-4 text-lg"
          onClick={() => {
            const trimmed = names.map((n, i) => n?.trim() || fallbackName(i));
            addPlayers(trimmed);
            onSubmit(trimmed);
          }}
        >
          {submitLabel ?? t.startMatch}
        </button>
      </div>

      {/* Avatar Picker Modal */}
      {avatarPickerFor && (
        <AvatarPickerModal
          playerName={avatarPickerFor}
          onClose={() => setAvatarPickerFor(null)}
        />
      )}
    </div>
  );
}
