import React from 'react';

export default function AlertModal({ isOpen, onClose, title, message, type = 'info' }) {
  if (!isOpen) return null;

  const typeStyles = {
    error: {
      icon: '❌',
      btnBg: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
      border: 'border-red-500/20',
      titleColor: 'text-red-400',
    },
    success: {
      icon: '✅',
      btnBg: 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500',
      border: 'border-emerald-500/20',
      titleColor: 'text-emerald-400',
    },
    info: {
      icon: 'ℹ️',
      btnBg: 'bg-purple-600 hover:bg-purple-700 focus:ring-purple-500',
      border: 'border-purple-500/20',
      titleColor: 'text-purple-400',
    },
  };

  const style = typeStyles[type] || typeStyles.info;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop overlay */}
      <div 
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>

      {/* Modal Card */}
      <div className={`relative bg-white dark:bg-slate-900 border ${style.border} rounded-2xl shadow-2xl p-6 w-full max-w-sm transform transition-all scale-100 animate-zoom-in text-slate-800 dark:text-slate-100 z-10`}>
        <div className="text-center">
          <div className="text-4xl mb-3">{style.icon}</div>
          <h3 className={`text-xl font-bold mb-2 ${style.titleColor}`}>{title}</h3>
          <p className="text-slate-650 dark:text-slate-300 text-sm mb-6 leading-relaxed">{message}</p>
          
          <button
            onClick={onClose}
            className={`w-full py-2.5 px-4 rounded-xl text-white font-semibold shadow-lg transition duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-900 active:scale-95 ${style.btnBg}`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
