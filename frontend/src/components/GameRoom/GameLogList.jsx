import React from 'react';
import { useGame } from '../../context/GameContext';

export default function GameLogList() {
  const { logs } = useGame();

  return (
    <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-6 transition-all duration-300 mt-6 flex flex-col max-h-[350px]">
      <h2 className="text-lg font-extrabold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <span>📜</span> Game Log
      </h2>
      
      {logs.length === 0 ? (
        <div className="flex-grow flex items-center justify-center py-6 text-center text-slate-400 dark:text-slate-500 text-xs italic border border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
          No turns completed yet. Start spinning!
        </div>
      ) : (
        <div className="flex-grow overflow-y-auto space-y-3.5 pr-1.5 scrollbar-thin scrollbar-thumb-purple-500/20 hover:scrollbar-thumb-purple-500/40">
          {logs.map((log) => (
            <div key={log.id} className="flex gap-2.5 text-xs border-b border-slate-100 dark:border-white/5 pb-3 last:border-0 last:pb-0 animate-fade-in">
              <span className={`w-2 h-2 mt-1 rounded-full shrink-0 ${log.type === 'TRUTH' ? 'bg-blue-500 shadow-sm shadow-blue-500/50 animate-pulse' : 'bg-pink-500 shadow-sm shadow-pink-500/50 animate-pulse'}`} />
              <div className="space-y-0.5">
                <p className="font-semibold text-slate-600 dark:text-slate-350">
                  <span className="font-extrabold text-slate-900 dark:text-white">{log.player}</span> drew a <span className={log.type === 'TRUTH' ? 'text-blue-500 font-bold' : 'text-pink-500 font-bold'}>{log.type}</span> card:
                </p>
                <p className="text-slate-500 dark:text-slate-400 italic leading-relaxed bg-slate-50 dark:bg-slate-950/30 p-2.5 rounded-xl mt-1.5 border border-slate-100 dark:border-white/5">
                  "{log.content}"
                </p>
              </div>
            </div>
          )).reverse()}
        </div>
      )}
    </div>
  );
}
