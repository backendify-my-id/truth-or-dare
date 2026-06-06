import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register, logout, error: authError } = useAuth();

  useEffect(() => {
    logout();
  }, [logout]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const error = localError || authError;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setLocalError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters');
      return;
    }

    setLocalError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const registeredEmail = email;
      await register(name, email, password);
      setSuccessMsg('Registration successful! We have sent a verification code to your email. Redirecting to OTP verification...');
      // Clear fields
      setName('');
      setEmail('');
      setPassword('');
      // Redirect to login with query parameters
      setTimeout(() => {
        window.location.href = `/login?email=${encodeURIComponent(registeredEmail)}&step=otp`;
      }, 3000);
    } catch (err) {
      console.error('Registration failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Create your account</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Get ready for real-time couple challenges</p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-950/40 border border-red-500/30 text-red-200 rounded-xl text-sm leading-relaxed animate-shake">
          ⚠️ {error}
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 rounded-xl text-sm leading-relaxed">
          🎉 {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-650 dark:text-slate-300 uppercase tracking-wider mb-2">
            Full Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="John Doe"
            className="w-full px-4 py-3 bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition duration-200"
            required
            disabled={isLoading || successMsg}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-650 dark:text-slate-300 uppercase tracking-wider mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full px-4 py-3 bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition duration-200"
            required
            disabled={isLoading || successMsg}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-650 dark:text-slate-300 uppercase tracking-wider mb-2">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min. 6 characters"
            className="w-full px-4 py-3 bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition duration-200"
            required
            disabled={isLoading || successMsg}
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || successMsg}
          className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold rounded-xl transition duration-200 shadow-lg hover:shadow-purple-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Creating Account...' : 'Register'}
        </button>
      </form>

      <div className="text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <a 
          href="/login" 
          className="text-purple-600 dark:text-purple-400 hover:text-purple-500 dark:hover:text-purple-300 font-semibold transition"
          onClick={(e) => {
            e.preventDefault();
            window.location.pathname = '/login';
          }}
        >
          Login here
        </a>
      </div>
    </div>
  );
}
