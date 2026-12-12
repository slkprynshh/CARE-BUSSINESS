import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validatePassword,
} from '../lib/authValidation';
import { AUTH_CONFIG, getSupabaseClient } from '../lib/supabase';
import { AppView } from '../types/styliq';

interface AuthViewsProps {
  mode: 'login' | 'register' | 'verify_email' | 'forgot_password' | 'reset_password';
  onNavigate: (view: AppView) => void;
  onAuthenticated: () => void;
}

const RESEND_COOLDOWN_SEC = 60;

export const AuthViews: React.FC<AuthViewsProps> = ({
  mode,
  onNavigate,
  onAuthenticated,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [isAdultConfirmed, setIsAdultConfirmed] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    setError(null);
    setNotice(null);
    setPassword('');
    setConfirmPassword('');
  }, [mode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const supabase = getSupabaseClient();
  const passwordEval = validatePassword(password, email);

  const handleOAuth = async (provider: 'google' | 'apple') => {
    if (!supabase) return;
    setError(null);
    setLoading(true);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: provider === 'google' ? 'openid email profile' : undefined,
      },
    });
    setLoading(false);
    if (oauthErr) {
      setError('Unable to start sign-in right now. Please try again.');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (!supabase) {
      setError('Account sign-in is not enabled in this local preview. Continue as Guest below.');
      return;
    }

    setLoading(true);
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: emailCheck.normalized,
      password,
    });
    setLoading(false);

    if (signInErr) {
      // Generic message to prevent account enumeration
      setError('Invalid email or password. Please check your details and try again.');
      return;
    }
    onAuthenticated();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }
    if (!isAdultConfirmed) {
      setError('STYLIQ is currently available only to adults aged 18 and older. No account data was stored.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms of Service to create your account.');
      return;
    }
    if (!passwordEval.valid) {
      setError(passwordEval.error || 'Please choose a stronger passphrase.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!supabase) {
      setError('Registration is not enabled in this local preview. Configure Supabase env vars to activate live accounts.');
      return;
    }

    setLoading(true);
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email: emailCheck.normalized,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          display_name: displayName.trim().slice(0, 80) || undefined,
          referral_code: referralCode.trim().slice(0, 32) || undefined,
          is_adult_confirmed: true,
          accepted_terms_version: 'draft-1.0',
          marketing_consent: marketingConsent,
        },
      },
    });
    setLoading(false);

    if (signUpErr) {
      // Generic message to avoid leaking whether an email is already registered
      setError('Unable to complete registration. Please check your details or try signing in.');
      return;
    }
    setPassword('');
    setConfirmPassword('');
    if (data.session) {
      onAuthenticated();
      return;
    }
    setNotice(
      'Account created. If your Supabase project still requires email confirmation, check your inbox or turn off "Confirm email" in Supabase Auth > Providers > Email.'
    );
  };

  const handleResendVerification = async () => {
    if (cooldown > 0) return;
    setError(null);
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError('Enter the email address you registered with to resend the link.');
      return;
    }
    if (!supabase) {
      setNotice('Preview mode: email delivery requires a configured Supabase + SMTP provider.');
      return;
    }
    setLoading(true);
    await supabase.auth.resend({
      type: 'signup',
      email: emailCheck.normalized,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setLoading(false);
    setCooldown(RESEND_COOLDOWN_SEC);
    setNotice('If an unverified account exists for that email, a fresh verification link has been sent.');
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }
    if (!supabase) {
      setNotice('If an account exists for that email, a password reset link would be sent once Supabase SMTP is configured.');
      return;
    }
    setLoading(true);
    await supabase.auth.resetPasswordForEmail(emailCheck.normalized, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    // Always generic to prevent email enumeration
    setNotice('If an account exists for that email address, we have sent a password reset link.');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!passwordEval.valid) {
      setError(passwordEval.error || 'Please choose a stronger passphrase.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!supabase) {
      setError('Password reset requires an active Supabase recovery session.');
      return;
    }
    setLoading(true);
    const { error: updErr } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updErr) {
      setError('This reset link may have expired. Please request a new password reset email.');
      return;
    }
    setPassword('');
    setConfirmPassword('');
    setNotice('Your password has been updated. You can now sign in.');
  };

  return (
    <div className="bg-[#F4F6FA] min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-[#2563EB] text-[10px] font-semibold uppercase tracking-[0.14em]">
            <ShieldCheck className="w-3.5 h-3.5" /> STYLIQ Account
          </span>
          <h1 className="font-display text-3xl font-bold text-[#09090B]">
            {mode === 'login' && 'Welcome back'}
            {mode === 'register' && 'Create your account'}
            {mode === 'verify_email' && 'Verify your email'}
            {mode === 'forgot_password' && 'Reset your password'}
            {mode === 'reset_password' && 'Set a new password'}
          </h1>
          <p className="text-xs text-[#525866] leading-relaxed">
            {mode === 'login' && 'Sign in to sync your Closet, Daily Brief, and style preferences.'}
            {mode === 'register' && 'Adults 18+ only. Zero phone numbers, photos, or measurements required.'}
            {mode === 'verify_email' && 'Check your inbox for a single-use verification link before syncing.'}
            {mode === 'forgot_password' && 'Enter your email and we will send a single-use reset link if registered.'}
            {mode === 'reset_password' && `Choose a memorable passphrase of at least ${PASSWORD_MIN_LENGTH} characters.`}
          </p>
        </div>

        {!AUTH_CONFIG.supabaseConfigured && (
          <div className="p-3 rounded-xl bg-[#F4F6FA] border border-[#E2E8F0] text-[11px] text-[#525866] leading-relaxed">
            <strong className="text-[#09090B]">Local Preview Mode:</strong> Live authentication is not yet configured in environment variables. You can explore STYLIQ as a guest anytime.
          </div>
        )}

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div role="status" className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {/* LOGIN */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-11 px-3.5 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B] focus:outline-none focus:border-[#2563EB]"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="text-xs font-semibold text-[#09090B]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => onNavigate('forgot_password')}
                  className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full h-11 pl-3.5 pr-11 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B] focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525866] hover:text-[#09090B] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Signing in…' : 'Sign in'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {(AUTH_CONFIG.googleEnabled || AUTH_CONFIG.appleEnabled) && (
              <div className="pt-3 space-y-2 border-t border-[#E2E8F0]">
                {AUTH_CONFIG.googleEnabled && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleOAuth('google')}
                    className="w-full h-11 rounded-full bg-white border border-[#E2E8F0] hover:border-[#09090B] text-xs font-semibold text-[#09090B] cursor-pointer"
                  >
                    Continue with Google
                  </button>
                )}
                {AUTH_CONFIG.appleEnabled && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleOAuth('apple')}
                    className="w-full h-11 rounded-full bg-[#09090B] text-white text-xs font-semibold cursor-pointer"
                  >
                    Continue with Apple
                  </button>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-[#E2E8F0] flex flex-col gap-2 text-center text-xs">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                New to STYLIQ? Create an account
              </button>
              {AUTH_CONFIG.guestEnabled && (
                <button
                  type="button"
                  onClick={() => onNavigate('today')}
                  className="text-[#525866] hover:text-[#09090B] cursor-pointer"
                >
                  Continue as Guest (local preview) →
                </button>
              )}
            </div>
          </form>
        )}

        {/* REGISTER */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Email address <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-11 px-3.5 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B] focus:outline-none focus:border-[#2563EB]"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Password ({PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} chars) <span className="text-[#B91C1C]">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={PASSWORD_MAX_LENGTH}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full h-11 pl-3.5 pr-11 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B] focus:outline-none focus:border-[#2563EB]"
                  placeholder="A memorable passphrase works best"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525866] hover:text-[#09090B] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-[#525866]">
                Strength: <strong className={passwordEval.valid ? 'text-[#16A34A]' : 'text-[#525866]'}>{password ? passwordEval.strengthLabel : 'Enter 15+ characters'}</strong> · No special symbol rules; paste &amp; password managers supported.
              </p>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Confirm password <span className="text-[#B91C1C]">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={PASSWORD_MAX_LENGTH}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full h-11 pl-3.5 pr-11 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B] focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525866] hover:text-[#09090B] cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium text-[#525866] mb-1">
                  Display name (optional)
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B]"
                />
              </div>
              <div>
                <label htmlFor="reg-ref" className="block text-xs font-medium text-[#525866] mb-1">
                  Referral code (optional)
                </label>
                <input
                  id="reg-ref"
                  type="text"
                  maxLength={32}
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B]"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] text-xs text-[#09090B]">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAdultConfirmed}
                  onChange={(e) => setIsAdultConfirmed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#2563EB]"
                />
                <span>I confirm that I am <strong>18 years or older</strong>. <span className="text-[#B91C1C]">*</span></span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#2563EB]"
                />
                <span>
                  I accept the{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('privacy_policy')}
                    className="text-[#2563EB] underline cursor-pointer"
                  >
                    Terms of Service
                  </button>
                  . <span className="text-[#B91C1C]">*</span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer text-[#525866]">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#2563EB]"
                />
                <span>Optional: send me product updates and style drops by email (not required).</span>
              </label>
            </div>

            <p className="text-[11px] text-[#525866] leading-relaxed">
              Privacy Notice: Your email and password are processed solely to create and secure your account. See our{' '}
              <button
                type="button"
                onClick={() => onNavigate('privacy_policy')}
                className="text-[#2563EB] underline cursor-pointer"
              >
                Privacy Policy
              </button>
              . Operated by {AUTH_CONFIG.legalEntityName}.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Creating account…' : 'Create account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="w-full text-center text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              Already have an account? Sign in
            </button>
          </form>
        )}

        {/* VERIFY EMAIL */}
        {mode === 'verify_email' && (
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="w-12 h-12 rounded-2xl bg-[#F4F6FA] border border-[#E2E8F0] flex items-center justify-center text-[#2563EB]">
                <MailCheck className="w-6 h-6" />
              </div>
            </div>
            <div>
              <label htmlFor="verify-email" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Registered email
              </label>
              <input
                id="verify-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B]"
              />
            </div>
            <button
              type="button"
              disabled={loading || cooldown > 0}
              onClick={handleResendVerification}
              className="w-full h-11 rounded-full bg-[#2563EB] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Resend verification email'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="w-full text-center text-xs font-semibold text-[#525866] hover:text-[#09090B] cursor-pointer"
            >
              Back to Sign in
            </button>
          </div>
        )}

        {/* FORGOT PASSWORD */}
        {mode === 'forgot_password' && (
          <form onSubmit={handleForgotPassword} className="space-y-4" noValidate>
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Email address
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-full bg-[#2563EB] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="w-full text-center text-xs font-semibold text-[#525866] hover:text-[#09090B] cursor-pointer"
            >
              Back to Sign in
            </button>
          </form>
        )}

        {/* RESET PASSWORD */}
        {mode === 'reset_password' && (
          <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reset-password" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                New password ({PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} chars)
              </label>
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full h-11 px-3.5 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="reset-confirm" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Confirm new password
              </label>
              <input
                id="reset-confirm"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full h-11 px-3.5 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-full bg-[#2563EB] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Updating…' : 'Update password'}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-center gap-4 text-[11px] text-[#525866]">
          <button
            type="button"
            onClick={() => onNavigate('privacy_policy')}
            className="hover:text-[#09090B] cursor-pointer"
          >
            Privacy Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('privacy_policy')}
            className="hover:text-[#09090B] cursor-pointer"
          >
            Terms
          </button>
          <span aria-hidden="true">·</span>
          <a href={`mailto:${AUTH_CONFIG.supportEmail}`} className="hover:text-[#09090B]">
            Support
          </a>
        </div>
      </div>
    </div>
  );
};
