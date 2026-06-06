import React, { useState } from 'react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GameProvider, useGame } from './context/GameContext';
import AuthLayout from './layouts/AuthLayouts';
import Login from './pages/Login';
import Register from './pages/Register';
import SsoCallback from './pages/SsoCallback';
import LandingPage from './pages/LandingPage';
import GameRoom from './pages/GameRoom';
import ProfileModal from './components/ProfileModal';

const PRESET_AVATARS = {
  avatar_unicorn: '🦄',
  avatar_dragon: '🐉',
  avatar_fox: '🦊',
  avatar_panda: '🐼',
  avatar_ghost: '👻',
  avatar_alien: '👽',
};

const PROFILE_FRAMES = {
  default: 'border-slate-200 dark:border-white/10',
  bronze: 'border-amber-700 shadow-[0_0_6px_rgba(180,83,9,0.4)]',
  silver: 'border-slate-400 shadow-[0_0_6px_rgba(156,163,175,0.4)] animate-pulse',
  gold: 'border-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]',
  fire: 'border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.7)] animate-pulse',
};

const DashboardContent = () => {
  const { user, logout } = useAuth();
  const { roomCode } = useGame();
  const { theme, toggleTheme } = useTheme();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl" role="img" aria-label="Dice">🎲</span>
            <span className="font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400">
              Truth or Dare
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition text-sm"
              title="Toggle Theme"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            {user && (
              <div className="flex items-center gap-3 border-l border-slate-200 dark:border-white/15 pl-4">
                <div 
                  onClick={() => setIsProfileOpen(true)}
                  className="flex items-center gap-3 cursor-pointer group"
                  title="Klik untuk ubah profil & statistik"
                >
                  <div className="text-right hidden sm:block">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 group-hover:text-purple-500 dark:group-hover:text-purple-400 transition">Signed in as</p>
                    <p className="text-sm font-bold group-hover:text-purple-500 dark:group-hover:text-purple-400 transition">{user.name}</p>
                  </div>
                  
                  {/* Avatar Frame Container */}
                  <div className={`w-8 h-8 rounded-full bg-gradient-to-br from-purple-500/10 to-pink-500/10 flex items-center justify-center border-2 ${
                    PROFILE_FRAMES[user.active_frame] || PROFILE_FRAMES.default
                  } transition-all duration-300 group-hover:scale-105`}>
                    {user.preset_avatar && PRESET_AVATARS[user.preset_avatar] ? (
                      <span className="text-lg">{PRESET_AVATARS[user.preset_avatar]}</span>
                    ) : user.picture ? (
                      <img 
                        src={user.picture} 
                        alt={user.name} 
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-bold text-purple-600 dark:text-purple-400">{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
                    )}
                  </div>
                </div>
                
                <button
                  onClick={logout}
                  className="ml-2 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition duration-200 shadow-md"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Game Page Content */}
      <main className="max-w-6xl mx-auto p-4 md:py-8">
        {!roomCode ? <LandingPage /> : <GameRoom />}
      </main>

      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </div>
  );
};

const NavigationWrapper = () => {
  const { token, loading } = useAuth();
  const path = window.location.pathname;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-400 font-medium">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Handle SSO Callback route first
  if (path === '/sso-callback') {
    return <SsoCallback />;
  }

  // Handle public routes
  if (path === '/register') {
    return (
      <AuthLayout>
        <Register />
      </AuthLayout>
    );
  }

  if (path === '/login') {
    if (token) {
      window.location.pathname = '/';
      return null;
    }
    return (
      <AuthLayout>
        <Login />
      </AuthLayout>
    );
  }

  // Protected route fallback
  if (!token) {
    // Redirect to login if accessing root or any other pages
    if (path !== '/login') {
      window.location.pathname = '/login';
      return null;
    }
  }

  return (
    <GameProvider>
      <DashboardContent />
    </GameProvider>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NavigationWrapper />
      </AuthProvider>
    </ThemeProvider>
  );
}
