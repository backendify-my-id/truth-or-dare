import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateProfile, getProfileStatistics } from '../services/api';

const PRESET_AVATARS = [
  { id: 'avatar_unicorn', name: 'Unicorn', emoji: '🦄', bg: 'from-pink-500 to-rose-500' },
  { id: 'avatar_dragon', name: 'Dragon', emoji: '🐉', bg: 'from-red-600 to-amber-600' },
  { id: 'avatar_fox', name: 'Fox', emoji: '🦊', bg: 'from-orange-500 to-yellow-500' },
  { id: 'avatar_panda', name: 'Panda', emoji: '🐼', bg: 'from-slate-700 to-slate-900' },
  { id: 'avatar_ghost', name: 'Ghost', emoji: '👻', bg: 'from-indigo-400 to-purple-600' },
  { id: 'avatar_alien', name: 'Alien', emoji: '👽', bg: 'from-green-400 to-cyan-500' },
];

const PROFILE_FRAMES = [
  { id: 'default', name: 'Biasa', borderClass: 'border-slate-300 dark:border-white/20' },
  { id: 'bronze', name: 'Perunggu 🟤', borderClass: 'border-amber-700 shadow-[0_0_8px_rgba(180,83,9,0.5)]' },
  { id: 'silver', name: 'Perak ⚪', borderClass: 'border-slate-400 shadow-[0_0_10px_rgba(156,163,175,0.5)] animate-pulse' },
  { id: 'gold', name: 'Emas 🟡', borderClass: 'border-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.6)] font-bold' },
  { id: 'fire', name: 'Api Menyala 🔥', borderClass: 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-bounce-slow' },
];

const ACHIEVEMENT_ICONS = {
  feather: '🪶',
  shield: '🛡️',
  award: '🏆',
  zap: '⚡',
};

export default function ProfileModal({ isOpen, onClose }) {
  const { user, token, setUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('customize'); // 'customize' | 'stats' | 'settings'
  
  // Form fields
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [presetAvatar, setPresetAvatar] = useState('avatar_unicorn');
  const [activeFrame, setActiveFrame] = useState('default');
  const [isPrivate, setIsPrivate] = useState(false);
  
  // Settings & Security states
  const [defaultSoundOn, setDefaultSoundOn] = useState(() => localStorage.getItem('default_sound_on') !== 'false');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [passwordError, setPasswordError] = useState(null);
  const [passwordSaving, setPasswordSaving] = useState(false);
  
  // Data States
  const [stats, setStats] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [unlockedIds, setUnlockedIds] = useState(new Set());
  
  // Statuses
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // Sync state with user context
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBio(user.bio || '');
      setPresetAvatar(user.preset_avatar || 'avatar_unicorn');
      setActiveFrame(user.active_frame || 'default');
      setIsPrivate(user.is_private || false);
      setDefaultSoundOn(user.default_sound_on !== false);
    }
  }, [user, isOpen]);

  // Load stats and achievements
  useEffect(() => {
    if (isOpen && token) {
      const loadStats = async () => {
        setLoading(true);
        try {
          const res = await getProfileStatistics();
          if (res.success && res.data) {
            setStats(res.data.statistics);
            setAchievements(res.data.achievements || []);
            const unlockedSet = new Set((res.data.unlocked || []).map(ua => ua.achievement_id));
            setUnlockedIds(unlockedSet);
          }
        } catch (err) {
          console.error('Failed to load statistics:', err);
        } finally {
          setLoading(false);
        }
      };
      loadStats();
    }
  }, [isOpen, token]);

  if (!isOpen) return null;

  const handleToggleSound = (e) => {
    const checked = e.target.checked;
    setDefaultSoundOn(checked);
    localStorage.setItem('default_sound_on', checked ? 'true' : 'false');
  };

  const handleTogglePrivacy = async (checked) => {
    setIsPrivate(checked);
    setError(null);
    try {
      const res = await updateProfile({ is_private: checked });
      if (res.success && res.data && res.data.user) {
        setUser(res.data.user);
        setMessage(`Profil Anda kini bersifat ${checked ? 'privat' : 'publik'}.`);
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      setError('Gagal mengubah pengaturan privasi');
    }
  };

  const handleToggleSoundPreference = async (checked) => {
    setDefaultSoundOn(checked);
    localStorage.setItem('default_sound_on', checked ? 'true' : 'false');
    setError(null);
    try {
      const res = await updateProfile({ default_sound_on: checked });
      if (res.success && res.data && res.data.user) {
        setUser(res.data.user);
      }
    } catch (err) {
      setError('Gagal mengubah pengaturan default suara');
    }
  };

  const handleConnectBackendifySSO = () => {
    setError(null);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      window.location.href = `${apiUrl}/auth/sso-login`;
    } catch (err) {
      setError('Gagal menghubungkan Backendify SSO');
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi kata sandi baru tidak cocok');
      return;
    }
    setPasswordSaving(true);
    setPasswordError(null);
    setPasswordMessage(null);
    try {
      const { changePassword } = await import('../services/api');
      await changePassword(currentPassword, newPassword);
      setPasswordMessage('Kata sandi berhasil diubah!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordMessage(null), 4000);
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Gagal mengubah kata sandi');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await updateProfile({
        name,
        bio,
        preset_avatar: presetAvatar,
        active_frame: activeFrame,
        is_private: isPrivate,
      });

      if (res.success && res.data && res.data.user) {
        setUser(res.data.user);
        setMessage('Profil berhasil diperbarui!');
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan profil');
    } finally {
      setSaving(false);
    }
  };

  const selectedAvatar = PRESET_AVATARS.find(a => a.id === presetAvatar) || PRESET_AVATARS[0];
  const selectedFrame = PROFILE_FRAMES.find(f => f.id === activeFrame) || PROFILE_FRAMES[0];

  // Calculate stats ratios
  const totalTurns = stats ? (stats.truth_count + stats.dare_count) : 0;
  const truthPercent = totalTurns > 0 ? Math.round((stats.truth_count / totalTurns) * 100) : 50;
  const darePercent = totalTurns > 0 ? Math.round((stats.dare_count / totalTurns) * 100) : 50;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-2xl bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex justify-between items-center bg-gradient-to-r from-purple-500/10 to-pink-500/10">
          <div className="flex items-center gap-3">
            <span className="text-2xl">👤</span>
            <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400">
              Profil & Kustomisasi Pemain
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-white/10">
          <button
            onClick={() => setActiveTab('customize')}
            className={`flex-1 py-3 text-center text-sm font-bold border-b-2 transition duration-200 ${
              activeTab === 'customize'
                ? 'border-purple-600 dark:border-purple-400 text-purple-600 dark:text-purple-400 bg-purple-500/5'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            🎨 Kustomisasi Tampilan
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`flex-1 py-3 text-center text-sm font-bold border-b-2 transition duration-200 ${
              activeTab === 'stats'
                ? 'border-purple-600 dark:border-purple-400 text-purple-600 dark:text-purple-400 bg-purple-500/5'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            📊 Statistik & Lencana
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-3 text-center text-sm font-bold border-b-2 transition duration-200 ${
              activeTab === 'settings'
                ? 'border-purple-600 dark:border-purple-400 text-purple-600 dark:text-purple-400 bg-purple-500/5'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            ⚙️ Pengaturan Akun
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {message && (
            <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-600 dark:text-green-400 rounded-lg text-sm font-semibold flex items-center gap-2">
              ✨ {message}
            </div>
          )}
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 rounded-lg text-sm font-semibold flex items-center gap-2">
              ⚠️ {error}
            </div>
          )}

          {activeTab === 'customize' ? (
            <form onSubmit={handleSave} className="space-y-6">
              {/* Profile Preview */}
              <div className="flex flex-col items-center justify-center py-4 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/5">
                <div className="relative">
                  <div className={`w-24 h-24 rounded-full bg-gradient-to-br ${selectedAvatar.bg} flex items-center justify-center text-5xl border-4 ${selectedFrame.borderClass} transition-all duration-300 shadow-xl`}>
                    {selectedAvatar.emoji}
                  </div>
                  {activeFrame !== 'default' && (
                    <span className="absolute -bottom-2 -right-2 bg-purple-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider shadow">
                      {activeFrame}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-bold text-lg">{name || 'Pemain'}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-1 max-w-xs text-center px-4">
                  {bio || '"Belum menulis bio..."'}
                </p>
              </div>

              {/* Form Input fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Nama Panggilan
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masukkan nickname"
                    className="w-full px-4 py-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Bio Singkat
                  </label>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tulis bio singkat"
                    className="w-full px-4 py-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition dark:text-white"
                  />
                </div>
              </div>

              {/* Avatar Preset Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                  Pilih Karakter Avatar
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {PRESET_AVATARS.map((avatar) => (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => setPresetAvatar(avatar.id)}
                      className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition ${
                        presetAvatar === avatar.id
                          ? 'border-purple-500 bg-purple-500/10 scale-105 shadow-md'
                          : 'border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-white/5 hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <span className="text-3xl">{avatar.emoji}</span>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{avatar.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Frame Border Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                  Pilih Bingkai Profil (Cosmetic Frame)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {PROFILE_FRAMES.map((frame) => (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => setActiveFrame(frame.id)}
                      className={`py-2 px-3 rounded-lg border text-xs font-bold transition flex items-center justify-center text-center ${
                        activeFrame === frame.id
                          ? 'border-purple-500 bg-purple-500/10 scale-105 shadow-md text-purple-600 dark:text-purple-400'
                          : 'border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-white/5 hover:border-slate-300 dark:hover:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {frame.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Footer buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 font-bold transition text-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold hover:shadow-lg transition text-sm flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                      Menyimpan...
                    </>
                  ) : (
                    'Simpan Profil'
                  )}
                </button>
              </div>
            </form>
          ) : activeTab === 'stats' ? (
            <div className="space-y-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 space-y-4">
                  <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
                  <p className="text-sm text-slate-500">Memuat statistik dan lencana...</p>
                </div>
              ) : (
                <>
                  {/* Grid statistics metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-4 text-center">
                      <span className="text-2xl">🎮</span>
                      <p className="text-2xl font-black mt-2">{stats?.total_games || 0}</p>
                      <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">Total Main</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-4 text-center">
                      <span className="text-2xl">👑</span>
                      <p className="text-2xl font-black mt-2">{stats?.total_wins || 0}</p>
                      <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">Kemenangan</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-4 text-center">
                      <span className="text-2xl">✨</span>
                      <p className="text-2xl font-black mt-2">{stats?.total_points || 0}</p>
                      <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">Total Poin</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-4 text-center">
                      <span className="text-2xl">🏅</span>
                      <p className="text-2xl font-black mt-2">{unlockedIds.size}</p>
                      <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">Lencana Terbuka</p>
                    </div>
                  </div>

                  {/* Playstyle Bar (Truth vs Dare) */}
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-5">
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                      Gaya Bermain (Truth vs Dare Ratio)
                    </h4>
                    
                    <div className="flex justify-between text-sm font-bold mb-1">
                      <span className="text-blue-500">😇 Truth ({stats?.truth_count || 0})</span>
                      <span className="text-red-500">😈 Dare ({stats?.dare_count || 0})</span>
                    </div>

                    <div className="w-full h-4 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex">
                      <div 
                        style={{ width: `${truthPercent}%` }} 
                        className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full transition-all duration-500"
                        title={`Truth: ${truthPercent}%`}
                      ></div>
                      <div 
                        style={{ width: `${darePercent}%` }} 
                        className="bg-gradient-to-r from-red-500 to-pink-500 h-full transition-all duration-500"
                        title={`Dare: ${darePercent}%`}
                      ></div>
                    </div>
                    
                    <p className="text-xs text-slate-400 mt-2 text-center">
                      {totalTurns === 0 
                        ? 'Belum ada data turn bermain.'
                        : truthPercent > 60 
                          ? 'Gaya Anda: "The Silent Truthkeeper" (Lebih condong menjawab jujur)' 
                          : darePercent > 60 
                            ? 'Gaya Anda: "The Bold Adventurer" (Penyuka tantangan ekstrem)'
                            : 'Gaya Anda: "Balanced Joker" (Suka keseimbangan antara kejujuran & tantangan)'}
                    </p>
                  </div>

                  {/* Achievements and Badges Grid */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                      Daftar Lencana Pencapaian
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {achievements.map((achievement) => {
                        const isUnlocked = unlockedIds.has(achievement.id);
                        const iconEmoji = ACHIEVEMENT_ICONS[achievement.icon] || achievement.icon || '🏅';

                        return (
                          <div
                            key={achievement.id}
                            className={`p-4 rounded-xl border flex gap-4 items-center transition duration-300 ${
                              isUnlocked
                                ? 'bg-gradient-to-r from-purple-500/5 to-pink-500/5 border-purple-500/30 dark:border-purple-400/30'
                                : 'bg-slate-100/50 dark:bg-white/5 border-slate-200 dark:border-white/5 opacity-55 grayscale'
                            }`}
                          >
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl shadow-inner ${
                              isUnlocked 
                                ? 'bg-purple-500/20 border border-purple-500/40 text-purple-600 dark:text-purple-400 animate-pulse'
                                : 'bg-slate-300 dark:bg-slate-800 text-slate-400'
                            }`}>
                              {iconEmoji}
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <h5 className="font-bold text-sm truncate">{achievement.title}</h5>
                                {isUnlocked ? (
                                  <span className="text-green-500 text-xs">✓</span>
                                ) : (
                                  <span className="text-slate-400 text-xs">🔒</span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                                {achievement.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Account Integrations */}
              <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-5 animate-fade-in">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  🔗 Integrasi & Metode Autentikasi
                </h4>
                <div className="space-y-4">
                  {/* Email & Password */}
                  <div className="flex items-center justify-between p-3.5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">✉️</span>
                      <div>
                        <h5 className="text-sm font-bold">Email & Password</h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Masuk menggunakan alamat email dan kata sandi dasar</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-lg flex items-center gap-1">
                      ✓ Aktif
                    </span>
                  </div>

                  {/* Backendify SSO */}
                  <div className="flex items-center justify-between p-3.5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">🔑</span>
                      <div>
                        <h5 className="text-sm font-bold">Backendify SSO</h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Hubungkan dengan Backendify Identity Provider untuk sinkronisasi akun</p>
                      </div>
                    </div>
                    {user?.sso_sub ? (
                      <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-lg flex items-center gap-1">
                        ✓ Terhubung
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleConnectBackendifySSO}
                        className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-lg transition"
                      >
                        Hubungkan
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Preferences (Sound & Privacy) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Sound settings */}
                <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      🔊 Pengaturan Suara
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                      Efek suara akan menyala atau mati secara otomatis setiap kali Anda masuk ke room permainan baru.
                    </p>
                  </div>
                  <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-white/5">
                    <span className="text-sm font-semibold">Default Suara Menyala</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={defaultSoundOn}
                        onChange={(e) => handleToggleSoundPreference(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                </div>

                {/* Privacy settings */}
                <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      🔒 Privasi Profil
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                      Tentukan apakah profil Anda (statistik, lencana) dapat diintip oleh pemain lain di lobi room game.
                    </p>
                  </div>
                  <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-white/5">
                    <span className="text-sm font-semibold">Jadikan Profil Privat</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPrivate}
                        onChange={(e) => handleTogglePrivacy(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Security & Password */}
              <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-xl p-5">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  🔑 Keamanan & Ganti Sandi
                </h4>
                
                {passwordMessage && (
                  <div className="mb-4 p-2.5 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs font-bold rounded-lg flex items-center gap-1">
                    ✓ {passwordMessage}
                  </div>
                )}
                {passwordError && (
                  <div className="mb-4 p-2.5 bg-red-500/10 border border-red-500/20 text-red-650 dark:text-red-400 text-xs font-bold rounded-lg flex items-center gap-1">
                    ⚠️ {passwordError}
                  </div>
                )}

                {/* Info message if user is SSO and doesn't have a password set */}
                {user?.sso_sub && !user?.has_password && (
                  <div className="mb-4 p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-xs text-purple-650 dark:text-purple-400 leading-relaxed font-semibold">
                    💡 Akun Anda terhubung dengan SSO Backendify. Anda dapat menambahkan kata sandi lokal di bawah ini agar bisa masuk menggunakan email & kata sandi secara manual.
                  </div>
                )}

                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {user?.has_password ? (
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Sandi Saat Ini</label>
                        <input
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:text-white text-xs placeholder-slate-400 dark:placeholder-slate-500"
                        />
                      </div>
                    ) : (
                      <div className="sm:col-span-1 flex items-center justify-center bg-slate-100/50 dark:bg-white/5 border border-slate-200/30 rounded-lg p-2 text-center">
                        <span className="text-[10px] font-bold text-amber-500 dark:text-amber-400 uppercase tracking-wider">🔑 Buat Sandi Lokal Baru</span>
                      </div>
                    )}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Sandi Baru</label>
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:text-white text-xs placeholder-slate-400 dark:placeholder-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Konfirmasi Sandi</label>
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi sandi baru"
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:text-white text-xs placeholder-slate-400 dark:placeholder-slate-500"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-bold rounded-lg shadow hover:shadow-purple-500/25 transition active:scale-95 disabled:opacity-50"
                    >
                      {passwordSaving ? 'Memproses...' : user?.has_password ? 'Ubah Kata Sandi' : 'Buat Kata Sandi'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
