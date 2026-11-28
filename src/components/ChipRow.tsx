interface Props {
  /** Numbers to show as tappable chips */
  values: number[];
  value: number | null;
  onPick: (n: number) => void;
  isDisabled?: (n: number) => boolean;
  cols?: number;
  tone?: 'accent' | 'amber' | 'red' | 'blue';
  /** Optional custom label for a chip (defaults to the number) */
  render?: (n: number) => React.ReactNode;
}

const ACTIVE: Record<NonNullable<Props['tone']>, string> = {
  accent: 'bg-[rgb(var(--accent))] text-white shadow-sm',
  amber: 'bg-amber-500 text-white shadow-sm',
  red: 'bg-red-500 text-white shadow-sm',
  blue: 'bg-blue-500 text-white shadow-sm',
};

/** Row of quick-pick number chips (tap again to clear). Numbers stay left-to-right. */
export function ChipRow({ values, value, onPick, isDisabled, cols = 7, tone = 'accent', render }: Props) {
  return (
    <div dir="ltr" className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {values.map((n) => {
        const active = value === n;
        const blocked = !active && !!isDisabled?.(n);
        return (
          <button
            key={n}
            type="button"
            disabled={blocked}
            onClick={() => onPick(n)}
            className={
              'h-10 rounded-lg text-sm font-black tabular-nums transition active:scale-90 ' +
              (active ? ACTIVE[tone] : 'bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300') +
              (blocked ? ' opacity-25' : '')
            }
          >
            {render ? render(n) : n}
          </button>
        );
      })}
    </div>
  );
}
