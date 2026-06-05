import React, { useState } from 'react';
import { useGame } from '../context/GameContext';

export default function GameRoom() {
  const {
    roomCode,
    username,
    users,
    isHost,
    currentQuestion,
    isSpinning,
    requestSpin,
    leaveRoom,
    isConnected,
    currentTurnId,
  } = useGame();

  const [copied, setCopied] = useState(false);

  const me = users.find((u) => u.isYou);
  const myID = me ? me.socketId : null;
  const isMyTurn = currentTurnId === myID;

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isWaiting = users.length < 2;

  return (
    <div className="min-h-[80vh] p-2 md:p-6 animate-fade-in text-slate-800 dark:text-slate-100">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Connection status warning */}
        {!isConnected && (
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 px-4 py-3 rounded-2xl text-sm flex items-center gap-2">
            <span>⚠️</span>
            <span>Disconnected from the server. Attempting to reconnect...</span>
          </div>
        )}

        {/* Room Header Info */}
        <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-6 transition-all duration-300">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="text-center sm:text-left">
              <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-widest">Active Session</span>
              <h1 className="text-3xl font-black text-slate-800 dark:text-white">Room: {roomCode}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Welcome, <span className="font-bold text-slate-700 dark:text-slate-200">{username}</span></p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={copyRoomCode}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white rounded-2xl font-bold transition duration-200 border border-slate-200 dark:border-white/10 text-sm shadow-sm"
              >
                {copied ? '✓ Copied!' : '📋 Copy Code'}
              </button>
              <button
                onClick={leaveRoom}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white rounded-2xl font-bold transition duration-200 text-sm shadow-md shadow-rose-600/10"
              >
                Exit Game
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Sidebar - Active Players */}
          <div className="lg:col-span-1">
            <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-6 transition-all duration-300">
              <h2 className="text-lg font-extrabold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                <span>👥</span> Players
              </h2>
              <div className="space-y-3">
                {users.map((user) => {
                  const isActiveTurn = user.socketId === currentTurnId;
                  return (
                    <div
                      key={user.socketId}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all duration-300 ${
                        isActiveTurn
                          ? 'bg-purple-500/10 border-purple-500/30 dark:border-purple-500/20 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-950/40 border-slate-100 dark:border-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 text-white font-bold flex items-center justify-center text-xs shadow-md">
                            {user.username.charAt(0).toUpperCase()}
                          </div>
                          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></div>
                        </div>
                        <span className="text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center gap-1.5 flex-wrap">
                          {user.username}
                          {user.isYou && (
                            <span className="text-purple-600 dark:text-purple-400 font-bold text-[10px] bg-purple-500/10 dark:bg-purple-500/20 px-1.5 py-0.5 rounded-md">(You)</span>
                          )}
                          {isActiveTurn && (
                            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-[9px] uppercase tracking-wider bg-emerald-500/10 dark:bg-emerald-500/20 px-1.5 py-0.5 rounded-md">• Active Turn</span>
                          )}
                        </span>
                      </div>

                      {user.isHost && (
                        <span className="px-2 py-0.5 bg-purple-500/10 border border-purple-500/25 text-purple-600 dark:text-purple-300 text-[10px] font-black tracking-widest uppercase rounded-full">
                          Host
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
            </div>
          </div>

          {/* Main Game Area */}
          <div className="lg:col-span-2">
            {isWaiting ? (
              <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-12 text-center flex flex-col items-center justify-center h-full min-h-[350px]">
                <div className="text-7xl mb-4 animate-bounce">🎲</div>
                <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">
                  Waiting for Partner
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm max-w-sm">
                  Send the room code above to your partner. The board will activate immediately once they enter.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Question Display Card */}
                <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-8 min-h-[350px] flex items-center justify-center transition-all duration-300 relative overflow-hidden">
                  
                  {isSpinning ? (
                    <div className="text-center space-y-4">
                      <div className="text-7xl animate-spin inline-block">🎲</div>
                      <p className="text-xl font-bold text-purple-600 dark:text-purple-400 tracking-wider">
                        Choosing a challenge...
                      </p>
                    </div>
                  ) : currentQuestion ? (
                    // Complete dynamic question container
                    <div className="text-center w-full space-y-6 animate-zoom-in">
                      <div className="flex flex-col items-center justify-center">
                        <span 
                          className={`inline-block px-5 py-1.5 rounded-full text-xs font-black tracking-widest text-white uppercase shadow-md ${
                            currentQuestion.type === 'TRUTH'
                              ? 'bg-gradient-to-r from-blue-500 to-indigo-600'
                              : 'bg-gradient-to-r from-pink-500 to-rose-600'
                          }`}
                        >
                          {currentQuestion.type}
                        </span>
                        {currentQuestion.category && (
                          <span className="text-xs text-slate-400 font-bold mt-2.5 uppercase tracking-widest bg-slate-100 dark:bg-slate-950/60 px-3 py-1 rounded-full">
                            Category: {currentQuestion.category}
                          </span>
                        )}
                      </div>
                      
                      {/* Stylized background box for the card content */}
                      <div className={`p-6 md:p-8 rounded-3xl border border-white/5 shadow-inner ${
                        currentQuestion.type === 'TRUTH'
                          ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-500/10'
                          : 'bg-gradient-to-br from-pink-600 to-rose-700 text-white shadow-pink-500/10'
                      }`}>
                        <p className="text-xl md:text-2xl font-extrabold leading-relaxed text-shadow-md">
                          "{currentQuestion.content}"
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center space-y-4">
                      <div className="text-7xl">💖</div>
                      <h3 className="text-xl font-bold text-slate-800 dark:text-white">Ready to roll!</h3>
                      <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xs mx-auto">
                        Decide who goes first, then click one of the actions below to draw a card.
                      </p>
                    </div>
                  )}
                </div>

                {/* Turn Indicator Banner */}
                <div className={`p-4 rounded-2xl border text-center font-bold text-sm transition-all duration-300 shadow-sm ${
                  isMyTurn 
                    ? 'bg-purple-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400 animate-pulse'
                    : 'bg-slate-100 dark:bg-slate-950/45 border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400'
                }`}>
                  {isMyTurn ? (
                    <span>🎲 It's your turn to spin! Choose an action below.</span>
                  ) : (
                    <span>
                      ⏳ Waiting for {users.find(u => u.socketId === currentTurnId)?.username || 'your partner'} to spin...
                    </span>
                  )}
                </div>

                {/* Control Action Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    onClick={() => requestSpin('TRUTH')}
                    disabled={isSpinning || !isMyTurn}
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 active:scale-95 text-white font-extrabold py-4 px-6 rounded-2xl transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-lg shadow-lg shadow-blue-500/10 hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    🎯 Spin Truth
                  </button>
                  <button
                    onClick={() => requestSpin('DARE')}
                    disabled={isSpinning || !isMyTurn}
                    className="bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 active:scale-95 text-white font-extrabold py-4 px-6 rounded-2xl transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-lg shadow-lg shadow-pink-500/10 hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    🔥 Spin Dare
                  </button>
                  <button
                    onClick={() => requestSpin()}
                    disabled={isSpinning || !isMyTurn}
                    className="bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-400 hover:to-violet-500 active:scale-95 text-white font-extrabold py-4 px-6 rounded-2xl transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-lg shadow-lg shadow-purple-500/10 hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    🎲 Random Spin
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
