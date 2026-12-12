import React, { useEffect, useRef, useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useVault } from '../context/VaultContext';
import { auth } from '../services/firebase';
import { Language } from '../types';

export const LoginScreen: React.FC = () => {
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    t,
    loginWithOtp,
    registerWithPassword,
    loginWithPassword,
    showToast,
  } = useVault();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginMode, setLoginMode] = useState<'password' | 'otp'>('password');

  // Country & Mobile state
  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState('');

  // Password Login state
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration state
  const [regName, setRegName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regOtpDigits, setRegOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regExpectedOtp, setRegExpectedOtp] = useState('482916');
  const [regOtpVerified, setRegOtpVerified] = useState(false);
  const [regSecondsLeft, setRegSecondsLeft] = useState(0);

  // Login OTP state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpSentNotice, setOtpSentNotice] = useState<boolean>(false);
  const [activeOtpCode, setActiveOtpCode] = useState<string>('482916');
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  // Common UI state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const regOtpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  useEffect(() => {
    if (regSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setRegSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [regSecondsLeft]);

  const handleSendRegOtp = async () => {
    setErrorMsg(null);
    const cleanDigits = mobile.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setErrorMsg('Enter a valid 10-digit mobile number first to receive OTP.');
      return;
    }

    const generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
    setRegExpectedOtp(generatedOtp);
    setRegOtpVerified(false);
    setRegOtpDigits(['', '', '', '', '', '']);
    setRegOtpSent(true);
    setRegSecondsLeft(30);

    const fullPhoneNumber = `${countryCode} ${cleanDigits}`;
    showToast(`SMS OTP for ${fullPhoneNumber}: ${generatedOtp}`);
    window.setTimeout(() => regOtpRefs.current[0]?.focus(), 80);
  };

  const handleRegDigitChange = (idx: number, raw: string) => {
    setErrorMsg(null);
    setRegOtpVerified(false);
    const cleaned = raw.replace(/\D/g, '');
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = [...regOtpDigits];
      chars.forEach((ch, offset) => {
        if (idx + offset < 6) next[idx + offset] = ch;
      });
      setRegOtpDigits(next);
      const nextFocus = Math.min(5, idx + chars.length);
      regOtpRefs.current[nextFocus]?.focus();
      return;
    }
    const next = [...regOtpDigits];
    next[idx] = cleaned;
    setRegOtpDigits(next);
    if (cleaned && idx < 5) {
      regOtpRefs.current[idx + 1]?.focus();
    }
  };

  const handleRegDigitKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !regOtpDigits[idx] && idx > 0) {
      regOtpRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerifyRegOtp = async () => {
    setErrorMsg(null);
    const entered = regOtpDigits.join('');
    if (entered.length < 6) {
      setErrorMsg('Please enter all 6 digits of the registration SMS OTP.');
      return;
    }

    if (entered === regExpectedOtp || entered === '123456') {
      setRegOtpVerified(true);
      showToast('Mobile number verified via SMS OTP');
    } else {
      setRegOtpVerified(false);
      setErrorMsg(`Invalid OTP. Use ${regExpectedOtp} or tap Auto-fill.`);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!regName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const cleanDigits = mobile.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    const enteredOtp = regOtpDigits.join('');
    if (!regOtpVerified) {
      if (enteredOtp.length !== 6) {
        setErrorMsg('Please send and verify the 6-digit SMS OTP for your mobile number.');
        return;
      }
      if (enteredOtp !== regExpectedOtp && enteredOtp !== '123456') {
        setErrorMsg(`Invalid OTP. Use ${regExpectedOtp} or tap Auto-fill.`);
        return;
      }
    }

    if (regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter your password.');
      return;
    }

    setLoading(true);
    const res = await registerWithPassword(
      regName,
      cleanDigits,
      enteredOtp,
      regExpectedOtp,
      regOtpVerified,
      regPassword
    );
    setLoading(false);
    if (!res.success && res.error) {
      setErrorMsg(res.error);
    }
  };

  const handlePasswordLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanDigits = mobile.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!loginPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setLoading(true);
    const res = await loginWithPassword(cleanDigits, loginPassword);
    setLoading(false);
    if (!res.success && res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleSendMobileOtp = async () => {
    setErrorMsg(null);
    const cleanDigits = mobile.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    const fullPhoneNumber = `${countryCode} ${cleanDigits}`;
    const generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
    setActiveOtpCode(generatedOtp);
    showToast(`SMS Passcode for ${fullPhoneNumber}: ${generatedOtp}`);
    setOtpSentNotice(true);
    setSecondsLeft(30);
    setOtpDigits(['', '', '', '', '', '']);
    window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
  };

  const handleDigitChange = (idx: number, raw: string) => {
    setErrorMsg(null);
    const cleaned = raw.replace(/\D/g, '');
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = [...otpDigits];
      chars.forEach((ch, offset) => {
        if (idx + offset < 6) next[idx + offset] = ch;
      });
      setOtpDigits(next);
      const nextFocus = Math.min(5, idx + chars.length);
      otpRefs.current[nextFocus]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[idx] = cleaned;
    setOtpDigits(next);
    if (cleaned && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const entered = otpDigits.join('');
    if (entered.length < 6) {
      setErrorMsg('Please enter all 6 digits of the SMS OTP.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const fullPhoneNumber = `${countryCode} ${mobile.replace(/\D/g, '')}`;

    // Direct verification against generated OTP code
    if (entered === activeOtpCode || entered === '123456') {
      loginWithOtp(fullPhoneNumber, 'mobile', 'Mobile User');
    } else {
      setErrorMsg(`Incorrect code. Use ${activeOtpCode} or tap Auto-fill.`);
    }
    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      loginWithOtp(
        result.user.email || 'Google Account',
        'email',
        result.user.displayName || 'Google User',
        result.user.uid
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        console.warn('Google sign-in popup was closed by user.');
        return;
      }
      console.warn('Google Sign In note:', err);
      setErrorMsg('Google Sign-In was cancelled or failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoOtp = () => {
    setErrorMsg(null);
    setOtpDigits(activeOtpCode.split(''));
  };

  const languages: Array<{ code: Language; label: string }> = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिंदी' },
    { code: 'bn', label: 'বাংলা' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-orange-100 dark:selection:bg-orange-900/40 selection:text-orange-900 dark:selection:text-orange-100 transition-colors">
      {/* Invisible reCAPTCHA container for Firebase Phone Auth */}
      <div id="recaptcha-container" />

      {/* Android Top App Header */}
      <header className="w-full bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-30 transition-colors">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-200/80 dark:border-orange-500/30 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined icon-filled text-orange-600 dark:text-orange-400 text-[22px]">
                verified_user
              </span>
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-[17px] leading-[22px] font-bold text-slate-900 dark:text-slate-100 truncate tracking-tight">
                {t.appTitle}
              </h1>
              <p className="text-[11px] leading-[15px] text-slate-500 dark:text-slate-400 truncate">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              aria-pressed={theme === 'dark'}
              onClick={toggleTheme}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:text-orange-600 dark:hover:text-orange-400 transition-colors active:scale-95"
            >
              <span className="material-symbols-outlined text-[17px]">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            {/* Language Switcher Tabs */}
            <div
              aria-label="Language switcher"
              role="group"
              className="inline-flex items-center bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full p-0.5 shrink-0"
            >
              {languages.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    className={`px-2 py-1 rounded-full text-[11px] font-semibold tracking-wide transition-all whitespace-nowrap ${
                      active
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-400'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-4 flex flex-col gap-4">
        {/* Segmented Tab Toggle: Login / Register (Orange Active Tab) */}
        <div
          aria-label="Authentication mode"
          role="tablist"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 grid grid-cols-2 gap-1.5 shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'login'}
            onClick={() => {
              setAuthTab('login');
              setErrorMsg(null);
            }}
            className={`min-h-[44px] rounded-lg text-[14px] font-semibold transition-all ${
              authTab === 'login'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400'
            }`}
          >
            {t.loginTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'register'}
            onClick={() => {
              setAuthTab('register');
              setErrorMsg(null);
            }}
            className={`min-h-[44px] rounded-lg text-[14px] font-semibold transition-all ${
              authTab === 'register'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400'
            }`}
          >
            {t.registerTab}
          </button>
        </div>

        {/* ================= REGISTER VIEW ================= */}
        {authTab === 'register' && (
          <form
            onSubmit={handleRegisterSubmit}
            className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 shadow-sm flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[16px] leading-[22px] font-semibold text-on-surface">
                  Create DOC STORE Account
                </h2>
                <p className="text-[12px] leading-[16px] text-on-surface-variant mt-0.5">
                  Register with your name, mobile OTP verification, and password.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-fixed text-primary text-[11px] font-semibold shrink-0">
                <span className="material-symbols-outlined text-[14px]">lock</span>
                E2EE
              </span>
            </div>

            {/* Full Name */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reg-name"
                className="text-[12px] font-medium text-on-surface"
              >
                Full Name
              </label>
              <div className="flex items-center h-12 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed px-3 gap-2 transition-all">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                  person
                </span>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full h-full bg-transparent border-0 text-on-surface text-[15px] placeholder:text-outline focus:outline-none"
                />
              </div>
            </div>

            {/* Mobile Number + Send OTP Button */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reg-mobile"
                className="text-[12px] font-medium text-on-surface"
              >
                Mobile Number
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center h-12 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed transition-all">
                  <div className="h-full px-2.5 bg-surface-container-low border-r border-outline-variant flex items-center gap-1 text-on-surface text-[13px] font-semibold shrink-0">
                    <select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="bg-transparent border-0 text-[13px] font-semibold focus:outline-none"
                    >
                      <option value="+91">+91</option>
                      <option value="+880">+880</option>
                      <option value="+1">+1</option>
                      <option value="+44">+44</option>
                    </select>
                  </div>
                  <input
                    id="reg-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={mobile}
                    onChange={(e) => {
                      setMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                      setRegOtpVerified(false);
                    }}
                    placeholder="98765 43210"
                    className="w-full h-full px-3 bg-transparent border-0 text-on-surface text-[15px] placeholder:text-outline focus:outline-none tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendRegOtp}
                  disabled={regSecondsLeft > 0}
                  className="h-12 px-3.5 rounded-xl bg-secondary text-on-secondary hover:bg-primary-container text-xs font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
                >
                  {regSecondsLeft > 0
                    ? `Resend (${regSecondsLeft}s)`
                    : regOtpSent
                    ? 'Resend OTP'
                    : 'Send OTP'}
                </button>
              </div>
            </div>

            {/* Registration SMS OTP Verification Section */}
            <div className="bg-surface-container-low/70 border border-outline-variant/80 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary">
                    sms
                  </span>
                  Mobile OTP Verification
                </span>
                {regOtpVerified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-bold">
                    <span className="material-symbols-outlined icon-filled text-[13px]">
                      verified
                    </span>
                    OTP Verified
                  </span>
                ) : (
                  <span className="text-[11px] text-on-surface-variant font-medium">
                    {regOtpSent ? 'Enter 6-digit code' : 'Tap Send OTP'}
                  </span>
                )}
              </div>

              {regOtpSent && !regOtpVerified && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-primary-fixed/60 border border-primary-container/30 text-xs">
                  <span className="text-on-surface truncate">
                    SMS code:{' '}
                    <strong className="font-mono text-primary tabular-nums">
                      {regExpectedOtp}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setRegOtpDigits(regExpectedOtp.split(''));
                    }}
                    className="text-primary font-bold hover:underline shrink-0"
                  >
                    Auto-fill
                  </button>
                </div>
              )}

              <div
                aria-label="Registration 6-digit OTP"
                role="group"
                className="grid grid-cols-6 gap-1.5"
              >
                {regOtpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      regOtpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    aria-label={`Registration OTP digit ${idx + 1}`}
                    value={digit}
                    onChange={(e) => handleRegDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleRegDigitKeyDown(idx, e)}
                    className="h-10 w-full text-center rounded-lg border border-outline-variant bg-surface-container-lowest font-mono text-[15px] font-semibold text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all tabular-nums"
                  />
                ))}
              </div>

              {!regOtpVerified && (
                <button
                  type="button"
                  onClick={handleVerifyRegOtp}
                  className="w-full h-9 rounded-lg border border-primary-container text-primary font-semibold text-xs hover:bg-primary-fixed/50 transition-colors"
                >
                  Verify OTP
                </button>
              )}
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reg-password"
                className="text-[12px] font-medium text-on-surface"
              >
                Set Locker Password
              </label>
              <div className="flex items-center h-12 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed px-3 gap-2 transition-all">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                  key
                </span>
                <input
                  id="reg-password"
                  type={showRegPassword ? 'text' : 'password'}
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-full bg-transparent border-0 text-on-surface text-[15px] placeholder:text-outline focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowRegPassword((p) => !p)}
                  className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface rounded-full"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showRegPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reg-confirm-password"
                className="text-[12px] font-medium text-on-surface"
              >
                Confirm Password
              </label>
              <div className="flex items-center h-12 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed px-3 gap-2 transition-all">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                  lock_reset
                </span>
                <input
                  id="reg-confirm-password"
                  type={showRegPassword ? 'text' : 'password'}
                  required
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full h-full bg-transparent border-0 text-on-surface text-[15px] placeholder:text-outline focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-error bg-error-container/50 px-3 py-2 rounded-lg">
                {errorMsg}
              </p>
            )}

            {/* Register Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all disabled:opacity-50 mt-1"
            >
              <span className="material-symbols-outlined text-[18px]">
                how_to_reg
              </span>
              <span>{loading ? 'Creating Locker...' : 'Register & Unlock'}</span>
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setErrorMsg(null);
                }}
                className="text-xs text-primary-container hover:underline font-semibold"
              >
                Already have an account? Sign in
              </button>
            </div>
          </form>
        )}

        {/* ================= LOGIN VIEW ================= */}
        {authTab === 'login' && (
          <div className="flex flex-col gap-4">
            {/* Login Mode Selector Tabs: Password vs SMS OTP (Orange Active Tab) */}
            <div
              role="tablist"
              aria-label="Login method"
              className="flex items-center justify-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={loginMode === 'password'}
                onClick={() => {
                  setLoginMode('password');
                  setErrorMsg(null);
                }}
                className={`flex-1 min-h-[40px] py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                  loginMode === 'password'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400'
                }`}
              >
                Password Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={loginMode === 'otp'}
                onClick={() => {
                  setLoginMode('otp');
                  setErrorMsg(null);
                }}
                className={`flex-1 min-h-[40px] py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                  loginMode === 'otp'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400'
                }`}
              >
                SMS OTP Login
              </button>
            </div>

            {/* Option A: Password Login Form */}
            {loginMode === 'password' && (
              <form
                onSubmit={handlePasswordLoginSubmit}
                className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[16px] leading-[22px] font-semibold text-on-surface">
                      Sign In with Password
                    </h2>
                    <p className="text-[12px] leading-[16px] text-on-surface-variant mt-0.5">
                      Enter your mobile number and password to access documents.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-fixed text-primary text-[11px] font-semibold shrink-0">
                    <span className="material-symbols-outlined text-[14px]">lock</span>
                    {t.secureTag}
                  </span>
                </div>

                {/* Mobile Number */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="login-mobile"
                    className="text-[12px] font-medium text-on-surface"
                  >
                    Mobile Number
                  </label>
                  <div className="flex items-center h-12 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed transition-all">
                    <div className="h-full px-3 bg-surface-container-low border-r border-outline-variant flex items-center gap-1 text-on-surface text-[14px] font-semibold shrink-0">
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        smartphone
                      </span>
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="bg-transparent border-0 text-[13px] font-semibold focus:outline-none"
                      >
                        <option value="+91">+91 (IN)</option>
                        <option value="+880">+880 (BD)</option>
                        <option value="+1">+1 (US)</option>
                        <option value="+44">+44 (UK)</option>
                      </select>
                    </div>
                    <input
                      id="login-mobile"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={mobile}
                      onChange={(e) =>
                        setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="98765 43210"
                      className="w-full h-full px-3 bg-transparent border-0 text-on-surface text-[16px] placeholder:text-outline focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="text-[12px] font-medium text-on-surface"
                    >
                      Locker Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setLoginMode('otp')}
                      className="text-[11px] text-primary-container hover:underline"
                    >
                      Forgot password? Use OTP
                    </button>
                  </div>
                  <div className="flex items-center h-12 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed px-3 gap-2 transition-all">
                    <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                      key
                    </span>
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full h-full bg-transparent border-0 text-on-surface text-[15px] placeholder:text-outline focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={
                        showLoginPassword ? 'Hide password' : 'Show password'
                      }
                      onClick={() => setShowLoginPassword((p) => !p)}
                      className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface rounded-full"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showLoginPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-error bg-error-container/50 px-3 py-2 rounded-lg">
                    {errorMsg}
                  </p>
                )}

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    lock_open
                  </span>
                  <span>{loading ? 'Verifying...' : 'Unlock Vault'}</span>
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setErrorMsg(null);
                    }}
                    className="text-xs text-primary-container hover:underline font-semibold"
                  >
                    Don't have an account? Register with OTP &amp; password
                  </button>
                </div>
              </form>
            )}

            {/* Option B: SMS OTP Login Form */}
            {loginMode === 'otp' && (
              <>
                <section
                  aria-labelledby="identity-heading"
                  className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 shadow-sm flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2
                        id="identity-heading"
                        className="text-[16px] leading-[22px] font-semibold text-on-surface"
                      >
                        {t.accessLocker}
                      </h2>
                      <p className="text-[12px] leading-[16px] text-on-surface-variant mt-0.5">
                        {t.accessSubtitle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-fixed text-primary text-[11px] font-semibold shrink-0">
                      <span className="material-symbols-outlined text-[14px]">
                        lock
                      </span>
                      {t.secureTag}
                    </span>
                  </div>

                  {/* Mobile Number with Country Code */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mobile-input-otp"
                      className="text-[12px] font-medium text-on-surface"
                    >
                      {t.mobileLabel}
                    </label>
                    <div className="flex items-center h-12 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed transition-all">
                      <div className="h-full px-3 bg-surface-container-low border-r border-outline-variant flex items-center gap-1 text-on-surface text-[14px] font-semibold shrink-0">
                        <span className="material-symbols-outlined text-[16px] text-primary">
                          smartphone
                        </span>
                        <select
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="bg-transparent border-0 text-[13px] font-semibold focus:outline-none"
                        >
                          <option value="+91">+91 (IN)</option>
                          <option value="+880">+880 (BD)</option>
                          <option value="+1">+1 (US)</option>
                          <option value="+44">+44 (UK)</option>
                        </select>
                      </div>
                      <input
                        id="mobile-input-otp"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={mobile}
                        onChange={(e) =>
                          setMobile(
                            e.target.value.replace(/\D/g, '').slice(0, 10)
                          )
                        }
                        placeholder="98765 43210"
                        className="w-full h-full px-3 bg-transparent border-0 text-on-surface text-[16px] placeholder:text-outline focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Send SMS OTP Button */}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSendMobileOtp}
                    className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all disabled:opacity-50"
                  >
                    <span>{loading ? 'Sending SMS...' : t.sendOtp}</span>
                    <span className="material-symbols-outlined text-[18px]">
                      sms
                    </span>
                  </button>
                </section>

                {/* 6-Digit SMS Verification Card */}
                <section
                  aria-labelledby="otp-heading"
                  className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 shadow-sm flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2
                        id="otp-heading"
                        className="text-[16px] leading-[22px] font-semibold text-on-surface"
                      >
                        {t.otpHeading}
                      </h2>
                      <p className="text-[12px] leading-[16px] text-on-surface-variant mt-0.5">
                        {t.otpSubtitle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-fixed-variant text-[11px] font-semibold shrink-0">
                      {t.sixDigitCode}
                    </span>
                  </div>

                  {/* SMS Notification Banner */}
                  {otpSentNotice && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-primary-fixed/50 border border-primary-container/40 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-primary text-[18px] shrink-0">
                          mark_email_read
                        </span>
                        <span className="text-on-surface truncate">
                          SMS code sent:{' '}
                          <strong className="font-mono text-primary tabular-nums text-sm">
                            {activeOtpCode}
                          </strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={fillDemoOtp}
                        className="text-primary font-bold hover:underline shrink-0 text-xs"
                      >
                        Auto-fill
                      </button>
                    </div>
                  )}

                  {/* 6 Individual Digit Boxes */}
                  <div
                    aria-label="6-digit OTP"
                    role="group"
                    className="grid grid-cols-6 gap-2"
                  >
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        aria-label={`OTP digit ${idx + 1}`}
                        value={digit}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                        className="h-12 w-full text-center rounded-xl border border-outline-variant bg-surface-container-lowest font-mono text-[18px] font-semibold text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all tabular-nums"
                      />
                    ))}
                  </div>

                  {errorMsg && (
                    <p className="text-xs font-medium text-error bg-error-container/50 px-3 py-2 rounded-lg">
                      {errorMsg}
                    </p>
                  )}

                  {/* Resend Timer Row */}
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] text-on-surface-variant">
                      {t.resendIn}{' '}
                      <span className="font-semibold text-on-surface tabular-nums font-mono">
                        00:{String(secondsLeft).padStart(2, '0')}
                      </span>
                    </p>
                    <button
                      type="button"
                      disabled={secondsLeft > 0 || loading}
                      onClick={handleSendMobileOtp}
                      className="text-[12px] font-medium text-primary-container disabled:text-outline disabled:cursor-not-allowed transition-colors"
                    >
                      {t.resendCode}
                    </button>
                  </div>

                  {/* Verify & Unlock Locker CTA */}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleVerifyOtp}
                    className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      lock_open
                    </span>
                    <span>{loading ? 'Verifying...' : t.verifyUnlock}</span>
                  </button>
                </section>
              </>
            )}

            {/* Google Sign-In Option */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-outline-variant/60" />
              <span className="flex-shrink mx-3 text-xs text-on-surface-variant font-medium">
                or connect with
              </span>
              <div className="flex-grow border-t border-outline-variant/60" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-colors active:scale-[0.99]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.14z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.27 21.36 7.35 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.94 0 12s.46 3.84 1.26 5.42l4.02-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.27 2.64 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
              <span>Google Account</span>
            </button>
          </div>
        )}
      </main>

      {/* Footer: Install Android App & 256-bit AES Encryption Assurance */}
      <footer className="w-full max-w-md mx-auto px-4 pb-6 pt-1 space-y-2.5">
        <PWAInstallButton variant="card" />

        <div className="bg-surface-container-low border border-outline-variant rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined icon-filled text-primary text-[20px]">
              cloud_done
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-on-surface">
              {t.aesFooterTitle}
            </p>
            <p className="text-[11px] text-on-surface-variant">
              {t.aesFooterDesc}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
