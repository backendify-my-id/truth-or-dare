import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import GameHeader from '../components/GameRoom/GameHeader';
import PlayerList from '../components/GameRoom/PlayerList';
import HostControls from '../components/GameRoom/HostControls';
import GameLogList from '../components/GameRoom/GameLogList';
import GameChat from '../components/GameRoom/GameChat';
import QuickReactions from '../components/GameRoom/QuickReactions';
import TurnIndicator from '../components/GameRoom/TurnIndicator';
import ControlButtons from '../components/GameRoom/ControlButtons';
import ActiveQuestionCard from '../components/GameRoom/ActiveQuestionCard';
import WinnerOverlay from '../components/GameRoom/WinnerOverlay';
import FloatingReactions from '../components/GameRoom/FloatingReactions';
import ResolutionOutcomeOverlay from '../components/GameRoom/ResolutionOutcomeOverlay';

export default function GameRoom() {
  const { users, isHost, messages } = useGame();
  const [activeTab, setActiveTab] = useState('lobby');
  const [unreadMessages, setUnreadMessages] = useState(false);

  // Unread badge trigger
  useEffect(() => {
    if (activeTab !== 'chat' && messages.length > 0) {
      setUnreadMessages(true);
    }
  }, [messages, activeTab]);

  useEffect(() => {
    if (activeTab === 'chat') {
      setUnreadMessages(false);
    }
  }, [activeTab]);

  const isWaiting = users.length < 2;

  return (
    <div className="min-h-[80vh] p-2 md:p-6 animate-fade-in text-slate-800 dark:text-slate-100">
      <div className="max-w-4xl mx-auto space-y-6">
        
        <GameHeader />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Sidebar */}
          <div className="lg:col-span-1">
            {/* Tab Switched Header */}
            <div className="flex bg-slate-100 dark:bg-slate-950/60 p-1 rounded-2xl mb-4 border border-slate-200/30 dark:border-white/5 shadow-inner animate-zoom-in">
              <button
                onClick={() => setActiveTab('lobby')}
                className={`flex-1 py-2 text-xs font-black rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 ${
                  activeTab === 'lobby'
                    ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <span>👥</span> Lobby
              </button>
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex-1 py-2 text-xs font-black rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 relative ${
                  activeTab === 'chat'
                    ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <span>💬</span> Chat
                {unreadMessages && (
                  <span className="absolute top-1 right-3 w-2.5 h-2.5 bg-rose-500 border border-white dark:border-slate-900 rounded-full animate-ping" />
                )}
              </button>
            </div>

            {activeTab === 'lobby' ? (
              <>
                <PlayerList />
                {isHost && <HostControls />}
                <GameLogList />
              </>
            ) : (
              <GameChat />
            )}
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
                <ActiveQuestionCard />
                <TurnIndicator />
                <QuickReactions />
                <ControlButtons />
              </div>
            )}
          </div>
        </div>
      </div>

      <FloatingReactions />
      <ResolutionOutcomeOverlay />
      <WinnerOverlay />
    </div>
  );
}
