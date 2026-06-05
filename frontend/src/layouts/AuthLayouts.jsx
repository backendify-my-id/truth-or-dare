import React from 'react';
import { useTheme } from '../context/ThemeContext';

export default function AuthLayout({ children }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-tr from-slate-50 via-purple-50 to-indigo-50 text-slate-800 transition-colors duration-300 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-900 dark:text-slate-100">
      
      {/* Theme Toggle Button (Top Right) */}
      <div className="absolute top-4 right-4">
        <button
          onClick={toggleTheme}
          className="p-3 bg-white/60 hover:bg-white/80 dark:bg-white/10 dark:hover:bg-white/20 active:scale-95 text-slate-800 dark:text-white backdrop-blur-md rounded-xl transition duration-200 border border-slate-200 dark:border-white/10 shadow-lg"
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>
      </div>

      <div className="w-full max-w-md">
        {/* Logo/Branding Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-block p-4 bg-purple-500/10 backdrop-blur-xl rounded-3xl border border-purple-500/20 dark:border-purple-500/30 shadow-2xl mb-4">
            <span className="text-5xl" role="img" aria-label="Heart Dice">💞</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 dark:from-purple-400 dark:via-pink-400 dark:to-indigo-400">
            Truth or Dare
          </h1>
          <p className="text-sm text-purple-600/80 dark:text-purple-300/80 font-semibold tracking-wide uppercase mt-1">
            Couple Sync Edition
          </p>
        </div>

        {/* Glassmorphic Container for children pages */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-white/5 shadow-2xl p-8 w-full transition-all duration-300">
          {children}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-xs text-slate-400 dark:text-purple-300/40 font-medium dark:font-light">
          Powered by <span className="font-bold dark:font-semibold text-slate-500 dark:text-purple-300/60">Backendify IdP v1.0</span>
        </div>
      </div>
    </div>
  );
}
