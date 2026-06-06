import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { toggleMute, getMuteStatus } from '../../utils/audio';

export default function GameHeader() {
  const { roomCode, username, leaveRoom, isConnected } = useGame();
  const [copied, setCopied] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(getMuteStatus());

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleMute = () => {
    const nextMuted = toggleMute();
    setIsAudioMuted(nextMuted);
  };

  return (
    <div className="space-y-4">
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
          <div className="flex gap-3 animate-fade-in">
            <button
              onClick={handleToggleMute}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white rounded-2xl font-bold transition duration-200 border border-slate-200 dark:border-white/10 text-sm shadow-sm flex items-center justify-center"
              title={isAudioMuted ? "Unmute Sound" : "Mute Sound"}
            >
              <span>{isAudioMuted ? '🔇' : '🔊'}</span>
            </button>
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
    </div>
  );
}
