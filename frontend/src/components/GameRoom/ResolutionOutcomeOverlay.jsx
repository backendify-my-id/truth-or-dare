import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';

export default function ResolutionOutcomeOverlay() {
  const { lastResolution, users } = useGame();
  const [resolutionShow, setResolutionShow] = useState(false);
  const [resolutionData, setResolutionData] = useState(null);

  useEffect(() => {
    if (lastResolution) {
      const player = users.find((u) => u.socketId === lastResolution.resolvedPlayerId);
      const playerName = player ? player.username : 'Pemain';
      const playerAvatar = player ? player.avatar : '👤';
      
      setResolutionData({
        name: playerName,
        avatar: playerAvatar,
        success: lastResolution.success,
        timeout: lastResolution.timeout,
      });
      setResolutionShow(true);

      const timer = setTimeout(() => {
        setResolutionShow(false);
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, [lastResolution, users]);

  if (!resolutionShow || !resolutionData) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-md animate-fade-in pointer-events-none select-none">
      <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/50 dark:border-white/10 p-8 rounded-3xl shadow-2xl max-w-sm w-[90%] text-center scale-up animate-zoom-in space-y-4">
        <div className="flex justify-center">
          <span className="text-6xl animate-bounce" role="img" aria-label="avatar">
            {resolutionData.avatar}
          </span>
        </div>
        
        <div className="space-y-1">
          <h3 className="text-xl font-black text-slate-800 dark:text-white">
            {resolutionData.name}
          </h3>
          <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">
            Hasil Putaran
          </p>
        </div>

        <div className={`py-4 px-6 rounded-2xl border font-extrabold text-lg ${
          resolutionData.timeout
            ? 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
            : resolutionData.success
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
            : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
        }`}>
          {resolutionData.timeout ? (
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl">⏱️</span>
              <span>Waktu Habis!</span>
              <span className="text-xs font-semibold opacity-85">0 Poin</span>
            </div>
          ) : resolutionData.success ? (
            <div className="flex flex-col items-center gap-1 animate-pulse">
              <span className="text-2xl animate-bounce">🎉</span>
              <span>Tantangan Sukses!</span>
              <span className="text-xs font-semibold opacity-85">+10 Poin</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl">❌</span>
              <span>Tantangan Gagal!</span>
              <span className="text-xs font-semibold opacity-85">0 Poin</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
