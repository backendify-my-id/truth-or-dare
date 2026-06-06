import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';

export default function HostControls() {
  const {
    enabledCategoriesTruth,
    enabledCategoriesDare,
    customQuestions,
    timerDuration,
    updateRoomConfig,
    addCustomQuestion,
  } = useGame();

  const [customQuestionText, setCustomQuestionText] = useState('');
  const [customQuestionType, setCustomQuestionType] = useState('TRUTH');

  return (
    <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-6 transition-all duration-300 mt-6 animate-fade-in animate-zoom-in">
      <h2 className="text-lg font-extrabold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <span>⚙️</span> Host Controls
      </h2>
      <div className="space-y-4 mb-6">
        <div className="space-y-2">
          <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Truth Categories 🔵
          </p>
          <div className="grid grid-cols-2 gap-2">
            {['Friendly', 'Party', 'Deep/Intimate', 'Custom'].map((cat) => {
              const isChecked = enabledCategoriesTruth.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => {
                    let updated;
                    if (isChecked) {
                      if (enabledCategoriesTruth.length > 1) {
                        updated = enabledCategoriesTruth.filter((c) => c !== cat);
                      } else {
                        return;
                      }
                    } else {
                      updated = [...enabledCategoriesTruth, cat];
                    }
                    updateRoomConfig(updated, enabledCategoriesDare);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-xl border transition duration-155 flex items-center justify-between ${
                    isChecked
                      ? 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
                      : 'bg-slate-50 dark:bg-slate-950/20 border-slate-200/40 dark:border-white/5 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="font-extrabold">{isChecked ? '✓' : '✗'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Dare Categories 🔴
          </p>
          <div className="grid grid-cols-2 gap-2">
            {['Friendly', 'Party', 'Deep/Intimate', 'Custom'].map((cat) => {
              const isChecked = enabledCategoriesDare.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => {
                    let updated;
                    if (isChecked) {
                      if (enabledCategoriesDare.length > 1) {
                        updated = enabledCategoriesDare.filter((c) => c !== cat);
                      } else {
                        return;
                      }
                    } else {
                      updated = [...enabledCategoriesDare, cat];
                    }
                    updateRoomConfig(enabledCategoriesTruth, updated);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-xl border transition duration-155 flex items-center justify-between ${
                    isChecked
                      ? 'bg-pink-500/10 border-pink-500/30 text-pink-600 dark:text-pink-400'
                      : 'bg-slate-50 dark:bg-slate-950/20 border-slate-200/40 dark:border-white/5 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="font-extrabold">{isChecked ? '✓' : '✗'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-200/40 dark:border-white/5">
          <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex justify-between">
            <span>Timer Duration ⏱️</span>
            <span className="text-purple-500 font-extrabold">{timerDuration}s</span>
          </p>
          <div className="flex gap-2">
            {[30, 60, 90].map((duration) => (
              <button
                key={duration}
                type="button"
                onClick={() => updateRoomConfig(enabledCategoriesTruth, enabledCategoriesDare, duration)}
                className={`flex-1 py-1.5 text-xs font-bold rounded-xl border transition duration-150 ${
                  timerDuration === duration
                    ? 'bg-purple-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400'
                    : 'bg-slate-50 dark:bg-slate-950/20 border-slate-200/40 dark:border-white/5 text-slate-400 dark:text-slate-500'
                }`}
              >
                {duration}s
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Add Custom Question Form */}
      <div className="space-y-3 pt-4 border-t border-slate-200/40 dark:border-white/5">
        <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex justify-between">
          <span>Add Custom Card</span>
          <span className="font-bold text-[10px] text-purple-500">
            {customQuestions.length} custom cards
          </span>
        </p>
        <div className="flex bg-slate-100 dark:bg-slate-950/60 p-1 rounded-xl border border-slate-200/30 dark:border-white/5 shadow-inner">
          {['TRUTH', 'DARE'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setCustomQuestionType(type)}
              className={`flex-1 py-1 text-[10px] font-black rounded-lg transition duration-150 ${
                customQuestionType === type
                  ? type === 'TRUTH'
                    ? 'bg-blue-500 text-white shadow-sm'
                    : 'bg-pink-500 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (customQuestionText.trim()) {
              addCustomQuestion(customQuestionType, customQuestionText.trim());
              setCustomQuestionText('');
            }
          }}
          className="space-y-2"
        >
          <textarea
            value={customQuestionText}
            onChange={(e) => setCustomQuestionText(e.target.value)}
            placeholder="Type challenge details..."
            rows="2"
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950/45 border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
          <button
            type="submit"
            disabled={!customQuestionText.trim()}
            className="w-full py-2 bg-purple-600 hover:bg-purple-500 active:scale-95 text-white font-extrabold text-xs rounded-xl transition duration-150 shadow-md shadow-purple-600/10 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add to Deck
          </button>
        </form>
      </div>
    </div>
  );
}
