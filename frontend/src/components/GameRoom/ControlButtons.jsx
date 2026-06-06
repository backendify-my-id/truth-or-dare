import React from 'react';
import { useGame } from '../../context/GameContext';

export default function ControlButtons() {
  const {
    isSpinning,
    currentQuestion,
    currentTurnId,
    users,
    requestSpin,
  } = useGame();

  const me = users.find((u) => u.isYou);
  const myID = me ? me.socketId : null;
  const isMyTurn = currentTurnId === myID;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <button
        onClick={() => requestSpin('TRUTH')}
        disabled={isSpinning || !isMyTurn || currentQuestion !== null}
        className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 active:scale-95 text-white font-extrabold py-4 px-6 rounded-2xl transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-lg shadow-lg shadow-blue-500/10 hover:shadow-xl transform hover:-translate-y-0.5"
      >
        🎯 Spin Truth
      </button>
      <button
        onClick={() => requestSpin('DARE')}
        disabled={isSpinning || !isMyTurn || currentQuestion !== null}
        className="bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 active:scale-95 text-white font-extrabold py-4 px-6 rounded-2xl transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-lg shadow-lg shadow-pink-500/10 hover:shadow-xl transform hover:-translate-y-0.5"
      >
        🔥 Spin Dare
      </button>
      <button
        onClick={() => requestSpin()}
        disabled={isSpinning || !isMyTurn || currentQuestion !== null}
        className="bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-400 hover:to-violet-500 active:scale-95 text-white font-extrabold py-4 px-6 rounded-2xl transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-lg shadow-lg shadow-purple-500/10 hover:shadow-xl transform hover:-translate-y-0.5"
      >
        🎲 Random Spin
      </button>
    </div>
  );
}
