import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { joinRoom, createRoom, error, setError } = useGame();
  const { user } = useAuth();
  const [roomCode, setRoomCode] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const avatars = ['🐼', '🦊', '🚀', '🎭', '🦄', '🦖', '🍕', '🍦', '🎈', '👾', '🐱', '🐶'];
  const [selectedAvatar, setSelectedAvatar] = useState('🐼');

  const handleCreateRoom = async () => {
    let displayName = usernameInput.trim();
    if (!displayName) {
      if (user && user.name) {
        displayName = user.name;
      } else {
        setError('Please enter your name');
        return;
      }
    }

    setIsCreating(true);
    setError(null);
    try {
      const code = await createRoom();
      joinRoom(code, displayName, selectedAvatar);
    } catch (err) {
      setError('Failed to create room. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinRoom = () => {
    let displayName = usernameInput.trim();
    if (!displayName) {
      if (user && user.name) {
        displayName = user.name;
      } else {
        setError('Please enter your name');
        return;
      }
    }
    if (!roomCode.trim()) {
      setError('Please enter a room code');
      return;
    }

    setIsJoining(true);
    setError(null);
    joinRoom(roomCode, displayName, selectedAvatar);
    setIsJoining(false);
  };

  return (
    <div className="flex items-center justify-center p-2 md:p-6 animate-fade-in">
      <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-2xl p-8 w-full max-w-md transition-all duration-300">
        <div className="text-center mb-8">
          <span className="text-5xl mb-2 block" role="img" aria-label="Sparkles">✨</span>
          <h2 className="text-3xl font-extrabold text-slate-800 dark:text-white">
            Play Truth or Dare
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Connect with a partner locally or over the internet!
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-300 rounded-2xl text-sm animate-shake">
            ⚠️ {error}
          </div>
        )}

        <div className="space-y-5">
          <div>
            <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Your Display Name
            </label>
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder={user && user.name ? `Default: ${user.name}` : "Enter your name"}
              className="w-full px-4 py-3 bg-slate-100 dark:bg-slate-950/50 border border-slate-200 dark:border-white/10 rounded-2xl text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition duration-200"
              maxLength={20}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && roomCode) {
                  handleJoinRoom();
                }
              }}
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Choose Avatar
            </label>
            <div className="flex flex-wrap gap-2.5 justify-center bg-slate-50 dark:bg-slate-950/30 p-3 rounded-2xl border border-slate-200/20 dark:border-white/5 shadow-inner">
              {avatars.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setSelectedAvatar(av)}
                  className={`w-10 h-10 flex items-center justify-center text-xl rounded-xl transition duration-150 transform hover:scale-110 active:scale-95 border ${
                    selectedAvatar === av
                      ? 'bg-purple-600 border-purple-500 text-white shadow-md shadow-purple-600/20 scale-105 font-bold'
                      : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          <div className="relative my-6 flex items-center justify-center text-xs uppercase text-slate-400 font-bold tracking-widest">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-white/15"></div>
            </div>
            <span className="relative px-3 bg-white dark:bg-slate-900 rounded-full">Room Setup</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
                Room Code
              </label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ABCDEF"
                className="w-full text-center tracking-widest font-mono text-xl uppercase px-4 py-3 bg-slate-100 dark:bg-slate-950/50 border border-slate-200 dark:border-white/10 rounded-2xl text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition duration-200"
                maxLength={6}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleJoinRoom();
                  }
                }}
              />
            </div>

            <button
              onClick={handleJoinRoom}
              disabled={isJoining || isCreating}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3.5 px-4 rounded-2xl transition duration-200 shadow-md hover:shadow-purple-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isJoining ? 'Joining...' : 'Join Game Room'}
            </button>
          </div>

          <div className="relative my-6 flex items-center justify-center text-xs uppercase text-slate-400 font-bold tracking-widest">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-white/15"></div>
            </div>
            <span className="relative px-3 bg-white dark:bg-slate-900 rounded-full">OR</span>
          </div>

          <button
            onClick={handleCreateRoom}
            disabled={isCreating || isJoining}
            className="w-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-bold py-3.5 px-4 rounded-2xl transition duration-200 shadow-lg hover:shadow-pink-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreating ? 'Creating...' : 'Create New Game Room'}
          </button>
        </div>
      </div>
    </div>
  );
}
