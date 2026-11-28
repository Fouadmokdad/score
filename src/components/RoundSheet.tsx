import { motion, AnimatePresence, useDragControls, type PanInfo } from 'framer-motion';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Small chip next to the title (the game name) */
  badge?: string;
  /** Tailwind gradient classes for the accent line, e.g. "from-violet-500 to-pink-500" */
  accent?: string;
  children: React.ReactNode;
}

/**
 * Full-height bottom sheet used for entering a new round.
 * Slides up over the scoreboard instead of pushing the page down, keeps the
 * Save button pinned at the bottom, and closes by tapping outside, the X,
 * dragging the handle down, or the browser/Android back gesture.
 */
export function RoundSheet({ open, onClose, title, badge, accent = 'from-amber-400 via-orange-400 to-rose-500', children }: Props) {
  const drag = useDragControls();

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Back gesture closes the sheet instead of leaving the match.
    window.history.pushState({ roundSheet: true }, '');
    const onPop = () => onClose();
    window.addEventListener('popstate', onPop);
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener('popstate', onPop);
      if (window.history.state?.roundSheet) window.history.back();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 600) onClose();
  };

  const node = (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end sm:items-center sm:justify-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            className="sheet-panel relative flex w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-[#f8fafc] shadow-[0_-20px_60px_-15px_rgba(15,23,42,0.35)] dark:bg-[#1b1a17] sm:rounded-[28px]"
            style={{ maxHeight: '92dvh' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={handleDragEnd}
          >
            <div className={`h-1 w-full bg-gradient-to-r ${accent}`} />

            {/* Header (drag handle area) */}
            <div
              className="shrink-0 cursor-grab touch-none border-b border-slate-200/70 bg-white/80 px-5 pb-3 pt-2 backdrop-blur dark:border-white/[0.06] dark:bg-white/[0.02]"
              onPointerDown={(e) => drag.start(e)}
            >
              <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-slate-300/80 dark:bg-white/15" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <h3 className="truncate text-lg font-black text-slate-900 dark:text-white">{title}</h3>
                  {badge && (
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">
                      {badge}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onClose}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition active:scale-90 dark:bg-white/[0.06] dark:text-slate-300"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div
              className="round-sheet-body flex-1 overflow-y-auto overscroll-contain px-4 pt-4"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return node;
  return createPortal(node, document.body);
}
