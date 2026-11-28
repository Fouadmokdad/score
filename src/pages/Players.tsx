import { useMemo, useState } from 'react';
import { UserPlus, Trash2, Pencil, Users } from 'lucide-react';
import { Layout } from '../components/Layout';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { AvatarPickerModal } from '../components/AvatarPickerModal';
import { useConfirm } from '../components/ConfirmDialog';
import { useSavedPlayers } from '../store/players';
import { useMatches } from '../store/matches';
import { useSettings } from '../store/settings';
import { matchParticipants } from '../logic/results';

/** Manage saved players: add, change picture, delete. */
export default function Players() {
  const en = useSettings().language === 'en';
  const confirm = useConfirm();
  const { players, addPlayer, removePlayer } = useSavedPlayers();
  const { matches } = useMatches();
  const [name, setName] = useState('');
  const [avatarFor, setAvatarFor] = useState<string | null>(null);

  // Games played / won per player, for a quick glance
  const record = useMemo(() => {
    const map = new Map<string, { games: number; wins: number }>();
    for (const m of matches) {
      if (!m.finished) continue;
      const info = matchParticipants(m);
      if (!info) continue;
      for (const n of info.names) {
        const key = n.trim().toLowerCase();
        const r = map.get(key) ?? { games: 0, wins: 0 };
        r.games += 1;
        if (info.winners.has(n)) r.wins += 1;
        map.set(key, r);
      }
    }
    return map;
  }, [matches]);

  const add = () => {
    if (!name.trim()) return;
    addPlayer(name);
    setName('');
  };

  const remove = async (n: string) => {
    const ok = await confirm({
      title: en ? `Delete ${n}?` : `حذف ${n}؟`,
      message: en ? 'Their past games stay in the history.' : 'ألعابه القديمة بتضل بالسجل.',
      confirmText: en ? 'Delete' : 'حذف',
      cancelText: en ? 'Cancel' : 'إلغاء',
      tone: 'danger',
    });
    if (ok) removePlayer(n);
  };

  return (
    <Layout back title={en ? 'Players' : 'اللاعبين'}>
      <div className="card mb-3 !p-3">
        <div className="flex gap-2">
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder={en ? 'New player name' : 'اسم لاعب جديد'}
          />
          <button className="btn-primary shrink-0 px-4" onClick={add} aria-label={en ? 'Add' : 'إضافة'}>
            <UserPlus className="h-5 w-5" />
          </button>
        </div>
      </div>

      {players.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 py-10 text-center text-sm text-slate-400">
          <Users className="h-8 w-8" />
          {en ? 'No players yet. Add the people you play with.' : 'ما في لاعبين بعد. زيد الناس يلي بتلعب معهم.'}
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="flex items-center justify-between px-4 pb-1 pt-3 text-xs font-extrabold text-slate-500 dark:text-slate-400">
            <span>{en ? 'Saved players' : 'اللاعبين المحفوظين'}</span>
            <span dir="ltr">{players.length}</span>
          </div>
          <div className="divide-y divide-black/[0.04] dark:divide-white/[0.05]">
            {players.map((p) => {
              const r = record.get(p.name.trim().toLowerCase());
              return (
                <div key={p.name} className="flex items-center gap-3 px-3 py-2.5">
                  <button className="group relative shrink-0 rounded-full" onClick={() => setAvatarFor(p.name)} aria-label={en ? 'Change picture' : 'غيّر الصورة'}>
                    <PlayerAvatar name={p.name} size="md" />
                    <span className="absolute -bottom-0.5 -end-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/80 text-white ring-2 ring-white dark:ring-[#1b1a17]">
                      <Pencil className="h-2.5 w-2.5" />
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-extrabold text-slate-800 dark:text-slate-100">{p.name}</div>
                    <div className="text-[11px] font-semibold text-slate-400">
                      {r ? (en ? `${r.games} games · ${r.wins} wins` : `${r.games} لعبة · ${r.wins} فوز`) : en ? 'No games yet' : 'بعد ما لعب'}
                    </div>
                  </div>
                  <button
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-500/10 hover:text-red-500"
                    onClick={() => void remove(p.name)}
                    aria-label={en ? 'Delete' : 'حذف'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {avatarFor && <AvatarPickerModal playerName={avatarFor} onClose={() => setAvatarFor(null)} />}
    </Layout>
  );
}
