import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import SpinningWheel from '../SpinningWheel';
import { playTock } from '../../utils/audio';

export default function ActiveQuestionCard() {
  const {
    currentQuestion,
    questionDrawnAt,
    isSpinning,
    spinTargetType,
    currentQuestionPlayerId,
    timerDuration,
    users,
    resolveTurn,
  } = useGame();

  const [timeLeft, setTimeLeft] = useState(timerDuration);
  const [isTimeUp, setIsTimeUp] = useState(false);

  // Reset/Restore timer on new question or room join/rejoin
  useEffect(() => {
    if (currentQuestion && questionDrawnAt) {
      const drawnTime = new Date(questionDrawnAt).getTime();
      const elapsed = Math.max(0, Math.floor((Date.now() - drawnTime) / 1000));
      
      if (elapsed >= timerDuration) {
        setTimeLeft(0);
        setIsTimeUp(true);
      } else {
        setTimeLeft(timerDuration - elapsed);
        setIsTimeUp(false);
      }
    } else {
      setTimeLeft(timerDuration);
      setIsTimeUp(false);
    }
  }, [currentQuestion, questionDrawnAt, timerDuration]);

  // Countdown timer interval
  useEffect(() => {
    if (!currentQuestion || isSpinning) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsTimeUp(true);
          return 0;
        }
        const nextVal = prev - 1;
        if (nextVal <= 10) {
          playTock();
        }
        return nextVal;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentQuestion, isSpinning]);

  const me = users.find((u) => u.isYou);
  const myID = me ? me.socketId : null;

  return (
    <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-8 min-h-[350px] flex items-center justify-center transition-all duration-300 relative overflow-hidden">
      
      {isSpinning || !currentQuestion ? (
        <SpinningWheel isSpinning={isSpinning} spinTargetType={spinTargetType} />
      ) : (
        <div className="text-center w-full space-y-6 animate-zoom-in">
          <div className="flex flex-col items-center justify-center">
            <span 
              className={`inline-block px-5 py-1.5 rounded-full text-xs font-black tracking-widest text-white uppercase shadow-md ${
                currentQuestion.type === 'SKIP_TURN'
                  ? 'bg-gradient-to-r from-slate-500 to-slate-700'
                  : currentQuestion.type === 'TRUTH'
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600'
                  : 'bg-gradient-to-r from-pink-500 to-rose-600'
              }`}
            >
              {currentQuestion.type}
            </span>
            
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">
              Challenge for:{' '}
              <span className="font-extrabold text-purple-600 dark:text-purple-400 bg-purple-500/5 px-2 py-0.5 rounded-lg border border-purple-500/10">
                {users.find((u) => u.socketId === currentQuestionPlayerId)?.username || 'Active Player'}
              </span>
            </p>

            {currentQuestion.category && (
              <span className="text-xs text-slate-400 font-bold mt-2.5 uppercase tracking-widest bg-slate-100 dark:bg-slate-950/60 px-3 py-1 rounded-full">
                Category: {currentQuestion.category}
              </span>
            )}
          </div>

          {/* Timer Bar */}
          <div className="max-w-xs mx-auto w-full px-4 py-2 bg-slate-50 dark:bg-slate-950/20 border border-slate-200/40 dark:border-white/5 rounded-2xl shadow-inner">
            <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-1000 ease-linear ${
                  timeLeft > (timerDuration / 2)
                    ? 'bg-emerald-500 shadow-sm shadow-emerald-500/30'
                    : timeLeft > 10
                    ? 'bg-amber-500 shadow-sm shadow-amber-500/30'
                    : 'bg-rose-500 animate-pulse shadow-sm shadow-rose-500/30'
                }`}
                style={{ width: `${(timeLeft / timerDuration) * 100}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] mt-1.5 font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              <span>⏱️ Timer</span>
              <span className={`font-mono text-xs ${timeLeft <= 10 ? 'text-rose-500 animate-pulse font-black' : 'text-slate-600 dark:text-slate-300'}`}>
                {timeLeft}s
              </span>
            </div>
          </div>
          
          {/* Stylized background box for the card content */}
          <div className={`p-6 md:p-8 rounded-3xl border border-white/5 shadow-inner transition-all duration-300 relative overflow-hidden ${
            isTimeUp
              ? 'bg-gradient-to-br from-red-600 to-rose-800 text-white shadow-red-500/20 animate-shake'
              : currentQuestion.type === 'SKIP_TURN'
              ? 'bg-gradient-to-br from-slate-600 to-slate-800 text-white shadow-slate-500/10'
              : currentQuestion.type === 'TRUTH'
              ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-500/10'
              : 'bg-gradient-to-br from-pink-600 to-rose-700 text-white shadow-pink-500/10'
          }`}>
            {isTimeUp ? (
              <div className="text-center space-y-2 animate-zoom-in">
                <span className="text-4xl block animate-bounce" role="img" aria-label="Alarm">🚨</span>
                <h3 className="text-2xl font-black tracking-widest uppercase">Time's Up!</h3>
                <p className="text-xs text-red-200">The active player ran out of time to complete the challenge.</p>
              </div>
            ) : (
              <p className="text-xl md:text-2xl font-extrabold leading-relaxed text-shadow-md">
                "{currentQuestion.content}"
              </p>
            )}
          </div>

          {/* Verification Voting Section */}
          <div className="mt-4 pt-4 border-t border-slate-200/40 dark:border-white/5 flex flex-col items-center gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
              Verify Outcome
            </p>
            {isTimeUp ? (
              <div className="flex items-center gap-2 text-rose-500 dark:text-rose-400 font-bold text-sm bg-rose-500/10 px-4 py-2 rounded-2xl">
                <span>⏱️</span> Time's up — auto-resolving...
              </div>
            ) : myID === currentQuestionPlayerId ? (
              <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-sm bg-purple-500/10 px-4 py-2 rounded-2xl animate-pulse">
                <span>⏳</span> Waiting for other players to verify...
              </div>
            ) : (
              <div className="flex gap-4">
                <button
                  onClick={() => resolveTurn(currentQuestionPlayerId, true)}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-2xl font-bold transition duration-200 text-sm shadow-md shadow-emerald-600/10 flex items-center gap-1.5"
                >
                  <span>Success ✅ (+10 pts)</span>
                </button>
                <button
                  onClick={() => resolveTurn(currentQuestionPlayerId, false)}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white rounded-2xl font-bold transition duration-200 text-sm shadow-md shadow-rose-600/10 flex items-center gap-1.5"
                >
                  <span>Fail ❌ (0 pts)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
