import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function SsoCallback() {
  const { handleSSOLogin } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      const email = params.get('email');
      const name = params.get('name');
      const role = params.get('role');
      const id = params.get('id');

      if (!token) {
        throw new Error('Authentication token is missing from callback URL');
      }

      const user = {
        id,
        email,
        name,
        role,
      };

      console.log('OIDC SSO Callback details loaded:', user);
      handleSSOLogin(user, token);

      // Redirect back to root dashboard after a brief delay
      setTimeout(() => {
        window.location.href = '/';
      }, 1500);
    } catch (err) {
      console.error('SSO Callback error:', err);
      setError(err.message || 'Single Sign-On authentication failed');
    }
  }, [handleSSOLogin]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-tr from-slate-50 via-purple-50 to-indigo-50 text-slate-800 transition-colors duration-300 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-900 dark:text-slate-100 p-4">
      <div className="w-full max-w-sm text-center space-y-6 bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 rounded-3xl p-8 shadow-2xl backdrop-blur-md">
        {error ? (
          <div className="space-y-4">
            <span className="text-4xl" role="img" aria-label="Error cross">❌</span>
            <h2 className="text-xl font-bold text-red-500 dark:text-red-400">Authentication Failed</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">{error}</p>
            <button
              onClick={() => { window.location.href = '/login'; }}
              className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition duration-200"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative w-16 h-16 mx-auto">
              {/* Spinner */}
              <div className="w-16 h-16 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin"></div>
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Connecting...</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Validating your OIDC identity and logging you in securely.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
