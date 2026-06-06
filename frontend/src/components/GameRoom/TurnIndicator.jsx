import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';

export default function TurnIndicator() {
  const {
    users,
    currentTurnId,
    currentQuestion,
    questionDrawnAt,
    currentQuestionPlayerId,
    timerDuration,
  } = useGame();

  const [isTimeUp, setIsTimeUp] = useState(false);

  useEffect(() => {
    if (currentQuestion && questionDrawnAt) {
      const drawnTime = new Date(questionDrawnAt).getTime();
      const checkTimeUp = () => {
        const elapsed = Math.max(0, Math.floor((Date.now() - drawnTime) / 1000));
        if (elapsed >= timerDuration) {
          setIsTimeUp(true);
        } else {
          setIsTimeUp(false);
        }
      };

      checkTimeUp();
      const interval = setInterval(checkTimeUp, 1000);
      return () => clearInterval(interval);
    } else {
      setIsTimeUp(false);
    }
  }, [currentQuestion, questionDrawnAt, timerDuration]);

  const me = users.find((u) => u.isYou);
  const myID = me ? me.socketId : null;
  const isMyTurn = currentTurnId === myID;

  return (
    <div className={`p-4 rounded-2xl border text-center font-bold text-sm transition-all duration-300 shadow-sm ${
      isMyTurn && !currentQuestion
        ? 'bg-purple-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400 animate-pulse'
        : 'bg-slate-100 dark:bg-slate-950/45 border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400'
    }`}>
      {currentQuestion ? (
        isTimeUp ? (
          <span className="text-rose-600 dark:text-rose-400 animate-pulse">
            ⏱️ Time's up! Waiting for server to auto-resolve...
          </span>
        ) : myID === currentQuestionPlayerId ? (
          <span className="text-purple-600 dark:text-purple-400 animate-pulse">
            🤔 You are performing the challenge! Complete it before the timer runs out.
          </span>
        ) : (
          <span className="text-blue-600 dark:text-blue-400 animate-pulse">
            🗳️ {users.find(u => u.socketId === currentQuestionPlayerId)?.username || 'Your partner'} is performing the challenge. Verify the outcome!
          </span>
        )
      ) : isMyTurn ? (
        <span>🎲 It's your turn to spin! Choose an action below.</span>
      ) : (
        <span>
          ⏳ Waiting for {users.find(u => u.socketId === currentTurnId)?.username || 'your partner'} to spin...
        </span>
      )}
    </div>
  );
}
