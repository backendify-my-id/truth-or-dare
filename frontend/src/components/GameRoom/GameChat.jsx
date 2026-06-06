import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../../context/GameContext';

export default function GameChat() {
  const { messages, sendMessage, username } = useGame();
  const [messageText, setMessageText] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const onSubmit = (e) => {
    e.preventDefault();
    if (messageText.trim()) {
      sendMessage(messageText.trim());
      setMessageText('');
    }
  };

  return (
    <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200/50 dark:border-white/10 backdrop-blur-xl rounded-3xl shadow-xl p-6 transition-all duration-300 flex flex-col h-[520px] animate-fade-in">
      <h2 className="text-lg font-extrabold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <span>💬</span> Room Chat
      </h2>

      {messages.length === 0 ? (
        <div className="flex-grow flex items-center justify-center py-6 text-center text-slate-400 dark:text-slate-500 text-xs italic border border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
          No messages yet. Say hello!
        </div>
      ) : (
        <div className="flex-grow overflow-y-auto space-y-3.5 pr-1.5 scrollbar-thin scrollbar-thumb-purple-500/20 hover:scrollbar-thumb-purple-500/40">
          {messages.map((msg) => {
            const isMe = msg.sender === username;
            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-fade-in`}>
                <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold mb-0.5 px-1">{msg.sender}</span>
                <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs font-semibold leading-relaxed ${
                  isMe
                    ? 'bg-purple-600 text-white rounded-tr-none shadow-md shadow-purple-600/15'
                    : 'bg-slate-100 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 rounded-tl-none border border-slate-200/30 dark:border-white/5 shadow-sm'
                }`}>
                  {msg.content}
                </div>
                <span className="text-[9px] text-slate-400/65 font-mono mt-1 px-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="mt-4 flex gap-2 pt-3 border-t border-slate-200/50 dark:border-white/10"
      >
        <input
          type="text"
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          placeholder="Type a message..."
          maxLength={200}
          className="flex-grow px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950/45 border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
        />
        <button
          type="submit"
          className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 active:scale-95 text-white font-extrabold text-xs rounded-xl transition duration-155 shadow-md shadow-purple-600/10"
        >
          Send
        </button>
      </form>
    </div>
  );
}
