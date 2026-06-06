import React, { useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import { getMuteStatus } from '../../utils/audio';
import { unlockAchievement } from '../../services/api';

const Confetti = () => {
  const colors = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'];
  const pieces = Array.from({ length: 100 }).map((_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 5,
    duration: Math.random() * 3 + 2,
    size: Math.random() * 12 + 6,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-40">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute top-[-20px] rounded-sm animate-fall"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size * 0.4}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            animationIterationCount: 'infinite',
            transform: `rotate(${Math.random() * 360}deg)`,
            opacity: 0.75,
          }}
        />
      ))}
    </div>
  );
};

export default function WinnerOverlay() {
  const { users, isHost, resetScores, leaveRoom } = useGame();
  const { user } = useAuth();
  
  const WINNING_SCORE = 100;
  const winner = users.find((u) => u.points >= WINNING_SCORE);

  useEffect(() => {
    if (winner && getMuteStatus() && user) {
      unlockAchievement('silent_player')
        .then((res) => {
          if (res.success && !res.data?.already_unlocked) {
            console.log('Unlocked Silent Player achievement!');
          }
        })
        .catch((err) => console.error('Error unlocking achievement:', err));
    }
  }, [winner, user]);

  if (!winner) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-xl animate-fade-in text-white p-6 overflow-y-auto">
      <Confetti />
      
      <div className="max-w-md w-full text-center space-y-6 animate-zoom-in my-auto py-8">
        {/* Crown & Trophy */}
        <div className="relative inline-block">
          <span className="text-8xl block animate-bounce" role="img" aria-label="trophy">🏆</span>
          <span className="text-5xl absolute -top-8 left-[50%] translate-x-[-50%] rotate-[-15deg] animate-pulse">👑</span>
        </div>

        {/* Title */}
        <div className="space-y-1">
          <h1 className="text-4xl font-black bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent uppercase tracking-wider">
            JUARA GAME!
          </h1>
          <p className="text-slate-400 text-sm font-semibold tracking-wide">
            Permainan Selesai — Mahkota jatuh kepada:
          </p>
        </div>

        {/* Winner Spotlight Card */}
        <div className="bg-white/10 border border-white/20 rounded-3xl p-6 backdrop-blur-md shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 opacity-30 animate-pulse"></div>
          
          <div className="flex flex-col items-center gap-3 relative z-10">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-900 font-extrabold flex items-center justify-center text-4xl shadow-lg border-4 border-amber-400/50">
              {winner.avatar || '🐼'}
            </div>
            <div className="space-y-0.5">
              <h2 className="text-2xl font-black text-amber-300">{winner.username}</h2>
              <p className="text-sm font-extrabold text-slate-350">{winner.points} Poin</p>
            </div>
          </div>
        </div>

        {/* Final Standings Leaderboard */}
        <div className="space-y-3 text-left">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest pl-2">
            Klasemen Akhir
          </h3>
          <div className="space-y-2">
            {[...users].sort((a, b) => (b.points || 0) - (a.points || 0)).map((u, idx) => {
              const isWinner = u.socketId === winner.socketId;
              return (
                <div
                  key={u.socketId}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border transition duration-200 ${
                    isWinner
                      ? 'bg-amber-500/20 border-amber-500/30'
                      : 'bg-white/5 border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-black text-slate-400 w-4">
                      {idx + 1}.
                    </span>
                    <span className="text-lg">{u.avatar || '🐼'}</span>
                    <span className="font-bold text-sm">
                      {u.username} {u.isYou && <span className="text-[10px] text-purple-400 font-bold ml-1">(Anda)</span>}
                    </span>
                  </div>
                  <span className="text-sm font-extrabold text-slate-300">
                    {u.points || 0} pts
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reset / Restart Controls */}
        <div className="pt-4 space-y-3">
          {isHost ? (
            <button
              onClick={resetScores}
              className="w-full py-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 active:scale-95 text-slate-950 font-black rounded-2xl transition duration-200 text-lg shadow-xl shadow-amber-500/20"
            >
              🔄 Ulang Main (Reset Game)
            </button>
          ) : (
            <div className="text-center text-sm font-bold text-amber-300/80 bg-amber-500/5 border border-amber-500/20 py-3.5 px-4 rounded-2xl animate-pulse">
              ⏳ Menunggu Host memulai ulang permainan...
            </div>
          )}
          <button
            onClick={leaveRoom}
            className="w-full py-3 bg-white/10 hover:bg-white/15 active:scale-95 text-white font-extrabold rounded-2xl transition duration-200 text-sm"
          >
            Keluar Game
          </button>
        </div>
      </div>
      
      <style>{`
        @keyframes fall {
          0% {
            transform: translateY(-20px) rotate(0deg);
          }
          100% {
            transform: translateY(105vh) rotate(720deg);
          }
        }
        .animate-fall {
          animation-name: fall;
          animation-timing-function: linear;
        }
      `}</style>
    </div>
  );
}
