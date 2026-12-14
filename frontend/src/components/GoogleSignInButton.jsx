import React, { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import { authService } from '../services/authService.js';

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.25-.95 2.31-2.02 3.02l3.26 2.53c1.9-1.75 3-4.33 3-7.4 0-.71-.06-1.4-.18-2.05H12z" />
    <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.26-2.53c-.9.6-2.05.96-3.36.96-2.58 0-4.77-1.74-5.55-4.08H3.08v2.61A9.99 9.99 0 0 0 12 22z" />
    <path fill="#4A90E2" d="M6.45 13.92a6.03 6.03 0 0 1 0-3.84V7.47H3.08a9.99 9.99 0 0 0 0 9.06l3.37-2.61z" />
    <path fill="#FBBC05" d="M12 6c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.99 14.7 2 12 2a9.99 9.99 0 0 0-8.92 5.47l3.37 2.61C7.23 7.74 9.42 6 12 6z" />
  </svg>
);

const GoogleSignInButton = ({ redirectTo = '/', label = 'Continue with Google' }) => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const btnContainerRef = useRef(null);
  const [showSetupHint, setShowSetupHint] = useState(false);
  const [loading, setLoading] = useState(false);

  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  useEffect(() => {
    if (!clientId) return;

    const handleCredential = async (response) => {
      if (!response?.credential) return;
      try {
        setLoading(true);
        const res = await authService.googleOAuth(response.credential);
        const { token, user } = res.data;
        login(user, token);
        toast.success(`Signed in with Google as ${user.name}`);
        navigate(redirectTo, { replace: true });
      } catch (err) {
        toast.error(err.response?.data?.message || 'Google Sign-In failed on server.');
      } finally {
        setLoading(false);
      }
    };

    const renderButton = () => {
      if (!window.google?.accounts?.id || !btnContainerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredential,
      });
      btnContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(btnContainerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        width: 360,
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      renderButton();
      return;
    }

    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', renderButton);
      return () => existing.removeEventListener('load', renderButton);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = renderButton;
    document.head.appendChild(script);
  }, [clientId, login, navigate, redirectTo]);

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-slate-200" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">or</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>

      {clientId ? (
        <div className="flex flex-col items-center">
          <div ref={btnContainerRef} className={`w-full flex justify-center ${loading ? 'opacity-60 pointer-events-none' : ''}`} />
          {loading && <span className="text-[11px] text-slate-500 mt-1">Verifying Google account...</span>}
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => {
              setShowSetupHint((v) => !v);
              toast.info('Add GOOGLE_CLIENT_ID & VITE_GOOGLE_CLIENT_ID to activate live Google OAuth.');
            }}
            className="w-full py-2.5 px-5 rounded-full bg-white hover:bg-[#F4F5F7] border border-slate-300 text-[#111315] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors shadow-sm"
          >
            <GoogleMark />
            <span>{label}</span>
          </button>
          {showSetupHint && (
            <div className="rounded-2xl bg-[#DCE8FF]/45 border border-[#0066FF]/20 p-3 text-[11px] text-[#0F2958] leading-relaxed">
              <strong>Live Google OAuth Setup:</strong> Create an OAuth 2.0 Web Client ID in Google Cloud Console, add authorized origin <code className="font-mono bg-white/80 px-1 rounded">http://127.0.0.1:5173</code>, then set:
              <div className="font-mono text-[10px] mt-1 bg-white/80 rounded-lg p-2 text-slate-700">
                backend/.env → GOOGLE_CLIENT_ID=...<br />
                frontend/.env → VITE_GOOGLE_CLIENT_ID=...
              </div>
              Then restart backend &amp; frontend. Email/Password login &amp; signup work immediately.
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default GoogleSignInButton;
