'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import {
  GraduationCap,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { AnimatedCharacters, CharacterMood } from './AnimatedCharacters';
import LiquidWaveSpinner from '@/components/ui/spinner-10';

export const LoginPage: React.FC = () => {
  const { addToast, refreshSession } = useApp();
  const router = useRouter();

  const [credential, setCredential] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFocusedCredential, setIsFocusedCredential] = useState(false);
  const [isFocusedPassword, setIsFocusedPassword] = useState(false);

  const mood: CharacterMood = errorMessage
    ? 'error'
    : isLoading
      ? 'loading'
      : showPassword
        ? 'shy'
        : isFocusedCredential || isFocusedPassword
          ? 'looking'
          : 'idle';

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const input = credential.trim();
    const pass = password.trim();

    if (!input || !pass) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setIsLoading(true);

    try {
      const API_URL = '/api';
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: input, password: pass }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || 'Invalid credentials.');
        setIsLoading(false);
        return;
      }

      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('userId', data.user.id);
      sessionStorage.setItem('userRole', data.user.role);

      await refreshSession();

      const roleName = data.user.role === 'STUDENT' ? 'Student' : 'Faculty Advisor';
      addToast(`Logged in as ${roleName} (${data.user.name})`, 'success');

      if (data.user.role === 'STUDENT') {
        router.push(`/${data.user.roll_no.toLowerCase()}`);
      } else {
        router.push('/advisor');
      }
    } catch {
      console.error('Login request failed');
      setErrorMessage('Failed to connect to the server. Please ensure the backend is running.');
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <LiquidWaveSpinner size="md" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white text-slate-900 font-sans">
      {/* Left Side: Interactive Character Stage */}
      <div className="lg:w-1/2 bg-[#F4F4F6] flex flex-col items-center justify-center p-8 sm:p-12 relative overflow-hidden min-h-[280px] lg:min-h-screen">
        {/* Subtle top-left brand pill on desktop */}
        <div className="hidden lg:flex items-center gap-2.5 absolute top-8 left-8">
          <div className="w-8 h-8 bg-[#111827] rounded-xl flex items-center justify-center text-white shadow-sm">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="text-sm font-extrabold tracking-tight text-slate-900">Stud360</span>
        </div>

        <AnimatedCharacters
          mood={mood}
          isPasswordVisible={showPassword}
          isFocusedCredential={isFocusedCredential}
          isFocusedPassword={isFocusedPassword}
        />
      </div>

      {/* Right Side: Clean Minimal Login Form */}
      <div className="lg:w-1/2 flex-1 flex flex-col items-center justify-center p-6 sm:p-12 lg:p-16 bg-white">
        <div className="w-full max-w-[360px] animate-rise">
          {/* Top Icon + Heading */}
          <div className="flex flex-col items-center text-center mb-10">
            <div className="w-10 h-10 bg-[#111827] rounded-2xl flex items-center justify-center text-white shadow-md mb-5">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#111827]">
              Welcome back!
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-2">
              Please enter your details
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-6" noValidate>
            {/* Error banner */}
            {errorMessage && (
              <div
                role="alert"
                aria-live="polite"
                className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2.5 animate-shake"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* Credential (Email / Roll Number) */}
            <div>
              <label
                htmlFor="login-credential"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Roll Number or Email
              </label>
              <input
                id="login-credential"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={credential}
                onFocus={() => setIsFocusedCredential(true)}
                onBlur={() => setIsFocusedCredential(false)}
                onChange={(e) => {
                  setCredential(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="Enter your roll number or email"
                className="w-full py-2.5 bg-transparent border-b border-slate-300 text-sm font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:border-[#111827] outline-none transition-colors"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onFocus={() => setIsFocusedPassword(true)}
                  onBlur={() => setIsFocusedPassword(false)}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  placeholder="••••••••"
                  className="w-full py-2.5 pr-9 bg-transparent border-b border-slate-300 text-sm font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:border-[#111827] outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex items-center text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember me & Portal tag */}
            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-[#111827] focus:ring-[#111827] cursor-pointer"
                />
                <span className="text-xs text-slate-600 font-medium">Remember for 30 days</span>
              </label>
              <span className="text-[11px] font-semibold text-slate-400">
                Academic OD Portal
              </span>
            </div>

            {/* Primary Log In Pill Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-full text-sm font-semibold text-white bg-[#111827] hover:bg-[#1F2937] focus:outline-none focus:ring-4 focus:ring-slate-900/15 active:scale-[0.985] transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-slate-900/10 cursor-pointer mt-2"
            >
              <span>Log In</span>
            </button>
          </form>

          {/* Legal footer */}
          <p className="text-center text-[11px] text-slate-400 font-medium mt-10 leading-relaxed">
            By logging in, you agree to our{' '}
            <a href="#" className="text-slate-600 font-semibold hover:text-slate-900 hover:underline underline-offset-2">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="#" className="text-slate-600 font-semibold hover:text-slate-900 hover:underline underline-offset-2">
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
};
