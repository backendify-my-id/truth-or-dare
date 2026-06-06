import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';

const PRESET_AVATARS = {
  avatar_unicorn: '🦄',
  avatar_dragon: '🐉',
  avatar_fox: '🦊',
  avatar_panda: '🐼',
  avatar_ghost: '👻',
  avatar_alien: '👽',
};

const PROFILE_FRAMES = {
  default: 'border-slate-300 dark:border-white/20',
  bronze: 'border-amber-700 shadow-[0_0_6px_rgba(180,83,9,0.4)]',
  silver: 'border-slate-400 shadow-[0_0_8px_rgba(156,163,175,0.4)] animate-pulse',
  gold: 'border-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.55)]',
  fire: 'border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.75)] animate-pulse',
};

export default function PlayerList() {
  const { users, currentTurnId } = useGame();
  
  const [peekedUser, setPeekedUser] = useState(null);
  const [peekStats, setPeekStats] = useState(null);
  const [peekLoading, setPeekLoading] = useState(false);
  const [peekError, setPeekError] = useState(null);

  const isWaiting = users.length < 2;

  const handlePeekPlayer = async (targetPlayer) => {
    // If not registered (no userId), show simple card for Guest
    if (!targetPlayer.userId) {
      setPeekedUser({
        ...targetPlayer,
        isGuest: true
      });
      setPeekStats(null);
      return;
    }

    setPeekedUser(targetPlayer);
    setPeekLoading(true);
    setPeekError(null);
    setPeekStats(null);
    try {
      const { getTargetProfileStatistics } = await import('../../services/api');
      const res = await getTargetProfileStatistics(targetPlayer.userId);
      if (res.success && res.data) {
        setPeekStats(res.data);
      }
    } catch (err) {
      console.error(err);
      setPeekError('Gagal memuat profil');
    } finally {
      setPeekLoading(false);
    }
  };

  return (
    <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-6 transition-all duration-300">
      <h2 className="text-lg font-extrabold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <span>👥</span> Players
      </h2>
      <div className="space-y-3">
        {users.map((user) => {
          const isActiveTurn = user.socketId === currentTurnId;
          const displayAvatar = (user.presetAvatar && PRESET_AVATARS[user.presetAvatar]) || user.avatar || '🐼';
          const frameClass = PROFILE_FRAMES[user.activeFrame] || PROFILE_FRAMES.default;
          
          return (
            <div
              key={user.socketId}
              onClick={() => handlePeekPlayer(user)}
              className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all duration-350 cursor-pointer hover:scale-[1.015] active:scale-[0.99] ${
                isActiveTurn
                  ? 'bg-purple-500/10 border-purple-500/35 dark:border-purple-500/25 shadow-[0_0_8px_rgba(168,85,247,0.15)]'
                  : 'bg-slate-50 dark:bg-slate-950/40 border-slate-100 dark:border-white/5 hover:border-slate-250 dark:hover:border-white/10 hover:bg-slate-100/50 dark:hover:bg-slate-900/30'
              }`}
              title="Klik untuk intip profil & statistik pemain"
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  {/* Dynamic border frame applied directly to the avatar container */}
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 text-white font-bold flex items-center justify-center text-lg shadow-md border-2 ${frameClass} transition-all duration-300`}>
                    {displayAvatar}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></div>
                </div>
                <div className="flex flex-col">
                  <span className="text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center gap-1.5 flex-wrap">
                    {user.username}
                    {user.isYou && (
                      <span className="text-purple-650 dark:text-purple-400 font-bold text-[9px] bg-purple-500/10 dark:bg-purple-500/20 px-1.5 py-0.5 rounded-md uppercase tracking-wider">(You)</span>
                    )}
                    {isActiveTurn && (
                      <span className="text-emerald-600 dark:text-emerald-450 font-extrabold text-[8px] uppercase tracking-wider bg-emerald-500/10 dark:bg-emerald-500/20 px-1.5 py-0.5 rounded-md">• Active Turn</span>
                    )}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Score: {user.points || 0} pts
                  </span>
                </div>
              </div>

              {user.isHost ? (
                <span className="px-2.5 py-0.5 bg-purple-500/10 border border-purple-500/25 text-purple-600 dark:text-purple-355 text-[9px] font-black tracking-wider uppercase rounded-full">
                  Host
                </span>
              ) : (
                <span className="text-[10px] text-slate-450 dark:text-slate-500 hover:text-purple-500 dark:hover:text-purple-400 transition italic">
                  Peek 🔍
                </span>
              )}
            </div>
          );
        })}
      </div>

      {isWaiting ? (
        <div className="mt-5 p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl">
          <p className="text-amber-600 dark:text-amber-400 text-xs leading-relaxed text-center font-medium animate-pulse">
            ⏳ Waiting for partner to join...
          </p>
        </div>
      ) : (
        <div className="mt-5 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl">
          <p className="text-emerald-600 dark:text-emerald-400 text-xs leading-relaxed text-center font-bold">
            ✓ Both connected. Let's roll!
          </p>
        </div>
      )}

      {/* Peek Profile Modal Overlay */}
      {peekedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl flex flex-col p-6 transition-all duration-300">
            {/* Header */}
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-slate-550 dark:text-slate-400 flex items-center gap-1.5">
                🔍 Detail Profil Pemain
              </h3>
              <button
                onClick={() => setPeekedUser(null)}
                className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/15 text-sm"
              >
                ✕
              </button>
            </div>

            {/* Profile Avatar Card */}
            <div className="flex flex-col items-center justify-center py-4 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5 mb-4">
              <div className={`w-20 h-20 rounded-full bg-gradient-to-br from-purple-500/10 to-pink-500/15 flex items-center justify-center text-4xl border-4 ${
                PROFILE_FRAMES[peekedUser.activeFrame] || PROFILE_FRAMES.default
              } shadow-lg transition-transform duration-350 hover:scale-105`}>
                {(peekedUser.presetAvatar && PRESET_AVATARS[peekedUser.presetAvatar]) || peekedUser.avatar || '🐼'}
              </div>
              <h4 className="mt-3 font-bold text-base flex items-center gap-1.5">
                {peekedUser.username}
                {peekedUser.isYou && <span className="text-[10px] bg-purple-500/10 px-1.5 py-0.5 rounded-md text-purple-650 dark:text-purple-400 font-bold uppercase">(You)</span>}
              </h4>
              <p className="text-[10px] text-slate-450 dark:text-slate-400 font-semibold mt-1">
                {peekedUser.isGuest ? 'Pemain Tamu (Unregistered)' : 'Pemain Terdaftar 🛡️'}
              </p>
            </div>

            {/* Content loading / privat / stats */}
            {peekedUser.isGuest ? (
              <div className="text-center p-6 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
                <span className="text-3xl">👤</span>
                <h5 className="font-bold text-sm mt-2 text-slate-650 dark:text-slate-350">Akun Tamu</h5>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Pemain ini masuk tanpa akun. Daftarkan akun untuk melacak statistik bermain Anda dan mengoleksi lencana pencapaian!
                </p>
              </div>
            ) : peekLoading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3">
                <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Mengambil data statistik...</p>
              </div>
            ) : peekError ? (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-650 dark:text-red-400 text-xs font-bold rounded-xl text-center">
                ⚠️ {peekError}
              </div>
            ) : peekStats?.is_private ? (
              <div className="text-center p-8 bg-amber-500/5 border border-amber-500/10 rounded-xl">
                <span className="text-4xl block mb-2">🔒</span>
                <h5 className="font-bold text-sm text-amber-600 dark:text-amber-400">Profil Bersifat Privat</h5>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Pemain ini memilih untuk merahasiakan profil, lencana, dan statistiknya dari pemain lain.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Bio */}
                {peekStats?.user?.bio && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 italic text-center px-4 leading-relaxed mb-1">
                    "{peekStats.user.bio}"
                  </p>
                )}

                {/* Statistics Grid */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200/50 dark:border-white/5 rounded-lg p-2.5 text-center">
                    <span className="text-lg">🎮</span>
                    <p className="text-base font-black mt-0.5 text-slate-800 dark:text-white">{peekStats?.statistics?.total_games || 0}</p>
                    <p className="text-[9px] uppercase font-bold text-slate-400">Main</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200/50 dark:border-white/5 rounded-lg p-2.5 text-center">
                    <span className="text-lg">👑</span>
                    <p className="text-base font-black mt-0.5 text-slate-800 dark:text-white">{peekStats?.statistics?.total_wins || 0}</p>
                    <p className="text-[9px] uppercase font-bold text-slate-400">Menang</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200/50 dark:border-white/5 rounded-lg p-2.5 text-center">
                    <span className="text-lg">✨</span>
                    <p className="text-base font-black mt-0.5 text-slate-800 dark:text-white">{peekStats?.statistics?.total_points || 0}</p>
                    <p className="text-[9px] uppercase font-bold text-slate-400">Skor</p>
                  </div>
                </div>

                {/* Ratio Bar */}
                {peekStats?.statistics && (peekStats.statistics.truth_count + peekStats.statistics.dare_count) > 0 && (
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200/50 dark:border-white/5 rounded-xl p-3">
                    <div className="flex justify-between text-[11px] font-bold mb-1">
                      <span className="text-cyan-500">😇 Truth ({peekStats.statistics.truth_count})</span>
                      <span className="text-red-500">Dare ({peekStats.statistics.dare_count}) 😈</span>
                    </div>
                    <div className="w-full h-2 bg-slate-250 dark:bg-slate-800 rounded-full overflow-hidden flex">
                      <div 
                        style={{ width: `${Math.round((peekStats.statistics.truth_count / (peekStats.statistics.truth_count + peekStats.statistics.dare_count)) * 100)}%` }} 
                        className="bg-gradient-to-r from-cyan-400 to-cyan-500 h-full"
                      ></div>
                      <div 
                        style={{ width: `${Math.round((peekStats.statistics.dare_count / (peekStats.statistics.truth_count + peekStats.statistics.dare_count)) * 100)}%` }} 
                        className="bg-gradient-to-r from-red-500 to-pink-500 h-full"
                      ></div>
                    </div>
                  </div>
                )}

                {/* Badges unlocked */}
                <div>
                  <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Lencana Terbuka ({peekStats?.unlocked?.length || 0})
                  </h5>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200/30 dark:border-white/5">
                    {peekStats?.unlocked && peekStats.unlocked.length > 0 ? (
                      peekStats.unlocked.map((ua) => (
                        <span 
                          key={ua.achievement_id}
                          className="px-2 py-0.5 bg-purple-500/10 dark:bg-purple-500/20 border border-purple-500/25 rounded-md text-[10px] font-bold flex items-center gap-1"
                          title={ua.achievement?.description}
                        >
                          <span>{ua.achievement?.icon || '🏅'}</span>
                          <span>{ua.achievement?.title}</span>
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-slate-550 italic p-1.5 block">Belum ada lencana yang terbuka.</span>
                    )}
                  </div>
                </div>
              </div>
            )}
            <button
              onClick={() => setPeekedUser(null)}
              className="mt-6 w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition duration-200 active:scale-95 shadow-lg shadow-purple-500/10"
            >
              Selesai Mengintip
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

