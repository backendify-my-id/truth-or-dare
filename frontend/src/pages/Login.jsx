import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { generateRandomString, generateCodeChallenge } from '../utils/pkceHelper';

export default function Login() {
  const { login, verifyOtp, logout, error: authError } = useAuth();
  const [email, setEmail] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('email') || '';
  });
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('step') === 'otp' ? 'otp' : 'login';
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('step') === 'otp') {
      logout();
    }
  }, [logout]);
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState(null);

  const error = localError || authError;

  const handleStandardLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setLocalError('Please fill in all fields');
      return;
    }
    setLocalError(null);
    setIsLoading(true);
    try {
      await login(email, password);
      // If login succeeds without error, we transition to OTP entry step
      setStep('otp');
    } catch (err) {
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      setLocalError('Please enter a valid 6-digit OTP code');
      return;
    }
    setLocalError(null);
    setIsLoading(true);
    try {
      await verifyOtp(email, otp);
      // Successful verification will update AuthContext token and automatically redirect or refresh user profile
    } catch (err) {
      console.error('OTP verification error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSSOLogin = () => {
    setLocalError(null);
    setIsLoading(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      console.log('Redirecting to backend SSO authorization helper...');
      window.location.href = `${apiUrl}/auth/sso-login`;
    } catch (err) {
      console.error('SSO Initialization failed:', err);
      setLocalError('Failed to initialize Single Sign-On: ' + err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">
          {step === 'login' ? 'Sign in to play' : 'Enter OTP Verification'}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {step === 'login' 
            ? 'Connect with your partner for real-time fun' 
            : `We've sent a 6-digit OTP code to ${email}`}
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-950/40 border border-red-500/30 text-red-200 rounded-xl text-sm leading-relaxed animate-shake">
          ⚠️ {error}
        </div>
      )}

      {step === 'login' ? (
        <form onSubmit={handleStandardLogin} className="space-y-4">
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
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition duration-200"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold rounded-xl transition duration-200 shadow-lg hover:shadow-purple-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleOtpVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-650 dark:text-slate-300 uppercase tracking-wider mb-2">
              One-Time Password (OTP)
            </label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              maxLength={6}
              className="w-full text-center tracking-widest text-2xl font-bold px-4 py-3 bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition duration-200"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition duration-200 shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Verifying...' : 'Verify OTP & Login'}
          </button>

          <button
            type="button"
            onClick={() => setStep('login')}
            className="w-full py-2 text-sm text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-white transition duration-200"
          >
            Back to email login
          </button>
        </form>
      )}

      {step === 'login' && (
        <>
          <div className="relative my-6 flex items-center justify-center text-xs uppercase text-slate-500 font-medium tracking-widest">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-white/10"></div>
            </div>
            <span className="relative px-3 bg-white dark:bg-slate-900/60 backdrop-blur-md">Or Secure Connect</span>
          </div>

          {/* Backendify SSO Login Button */}
          <button
            onClick={handleSSOLogin}
            type="button"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white font-bold rounded-xl shadow-md transition duration-200 active:scale-95 hover:border-purple-500/30"
          >
            <span className="text-xl" role="img" aria-label="Key">🔑</span>
            Sign in with Backendify
          </button>

          <div className="text-center text-sm text-slate-500 dark:text-slate-400">
            Don't have an account?{' '}
            <a 
              href="/register" 
              className="text-purple-600 dark:text-purple-450 hover:text-purple-500 dark:hover:text-purple-300 font-semibold transition"
              onClick={(e) => {
                e.preventDefault();
                window.location.pathname = '/register';
              }}
            >
              Register here
            </a>
          </div>
        </>
      )}
    </div>
  );
}
