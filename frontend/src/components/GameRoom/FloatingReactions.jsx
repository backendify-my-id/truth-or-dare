import React from 'react';
import { useGame } from '../../context/GameContext';

export default function FloatingReactions() {
  const { activeReactions } = useGame();

  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {activeReactions.map((reaction) => (
        <div
          key={reaction.id}
          className="absolute bottom-8 animate-float-up text-4xl flex flex-col items-center gap-1.5"
          style={{ left: `${reaction.x}%`, willChange: 'transform, opacity' }}
        >
          <span>{reaction.emoji}</span>
          <span className="bg-slate-900/90 dark:bg-slate-950/90 backdrop-blur-sm text-[9px] font-black text-white px-2 py-0.5 rounded-full uppercase tracking-widest border border-white/10 shadow-lg">
            {reaction.sender}
          </span>
        </div>
      ))}
    </div>
  );
}
