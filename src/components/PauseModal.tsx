import { Home, Play, RotateCcw } from 'lucide-react';

interface PauseModalProps {
  isOnline?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseModal({ isOnline = false, onResume, onRestart, onMainMenu }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#090818]/78"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="w-full max-w-sm bg-[#161333] border-2 border-white/15 rounded-3xl p-6 shadow-2xl text-center">
        <h2 id="pause-modal-title" className="font-display font-bold text-3xl text-white mb-1">
          {isOnline ? 'Online Race Options' : 'Race Paused'}
        </h2>
        <p className="text-sm text-slate-300 mb-6">
          {isOnline
            ? 'The live online race continues while this menu is open.'
            : 'Catch your breath or jump right back onto the track.'}
        </p>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-lg shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>Resume Race</span>
          </button>

          {!isOnline && (
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-3 px-5 rounded-xl bg-[#312E81] hover:bg-[#3730A3] border border-white/15 text-white font-display font-semibold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
              <span>Restart Race</span>
            </button>
          )}

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full py-3 px-5 rounded-xl bg-[#1E1B4B] hover:bg-[#272356] border border-white/10 text-slate-200 font-display font-semibold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-5 h-5 text-slate-300" aria-hidden="true" />
            <span>{isOnline ? 'Leave Online Room' : 'Main Menu'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
