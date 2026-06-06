import React from 'react';
import { useGame } from '../../context/GameContext';

export default function QuickReactions() {
  const { sendReaction } = useGame();

  return (
    <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-2xl shadow-md p-3 flex items-center justify-between gap-3 animate-zoom-in">
      <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-2">Reactions</span>
      <div className="flex gap-2">
        {['❤️', '😂', '🔥', '😱', '👍', '🎉'].map((emoji) => (
          <button
            key={emoji}
            onClick={() => sendReaction(emoji)}
            className="w-9 h-9 flex items-center justify-center bg-slate-50 dark:bg-slate-950/40 hover:bg-purple-500/10 hover:scale-110 active:scale-95 border border-slate-200/35 dark:border-white/5 rounded-xl text-lg transition duration-150"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
