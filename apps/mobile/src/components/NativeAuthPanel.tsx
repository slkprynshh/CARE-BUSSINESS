import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validatePassword,
} from '@shared/lib/authValidation';
import { LG } from '../theme';

const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '').trim();

export interface MobileAuthUser {
  id: string;
  email: string;
  displayName?: string;
}

interface NativeAuthPanelProps {
  user: MobileAuthUser | null;
  onAuthSuccess: (user: MobileAuthUser) => void;
  onSignOut: () => void;
}

export const NativeAuthPanel: React.FC<NativeAuthPanelProps> = ({
  user,
  onAuthSuccess,
  onSignOut,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isAdultConfirmed, setIsAdultConfirmed] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const authConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

  if (user) {
    return (
      <View style={styles.card}>
        <Text style={styles.eyebrow}>ACCOUNT · SIGNED IN</Text>
        <Text style={styles.title}>{user.displayName || user.email}</Text>
        <Text style={styles.copy}>{user.email}</Text>
        <TouchableOpacity onPress={onSignOut} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>Sign out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleSubmit = async () => {
    setError(null);
    setNotice(null);

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      if (!authConfigured) {
        setNotice('If an account exists for that email, a reset link is sent when Supabase Auth is configured.');
        return;
      }
      setLoading(true);
      try {
        await fetch(`${SUPABASE_URL}/auth/v1/recover`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ email: emailCheck.normalized }),
        });
      } catch {
        // generic non-enumerating response
      } finally {
        setLoading(false);
      }
      setNotice('If an account exists for that email address, we have sent a password reset link.');
      return;
    }

    if (mode === 'register') {
      if (!isAdultConfirmed) {
        setError('STYLIQ is currently available only to adults aged 18 and older.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please accept the Terms of Service to create your account.');
        return;
      }
      const passEval = validatePassword(password, emailCheck.normalized);
      if (!passEval.valid) {
        setError(passEval.error || 'Choose a stronger 15+ character passphrase.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!authConfigured) {
        setError('Set EXPO_PUBLIC_SUPABASE_URL & EXPO_PUBLIC_SUPABASE_ANON_KEY to register. Guest mode remains active.');
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            email: emailCheck.normalized,
            password,
            data: {
              display_name: displayName.trim().slice(0, 80) || undefined,
              is_adult_confirmed: true,
              accepted_terms_version: 'draft-1.0',
              marketing_consent: marketingConsent,
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError('Unable to complete registration. Please check your details or sign in.');
          return;
        }
        setPassword('');
        setConfirmPassword('');
        const u = data.user;
        if (u?.id) {
          onAuthSuccess({
            id: u.id,
            email: u.email || emailCheck.normalized,
            displayName: displayName.trim() || undefined,
          });
        } else {
          setNotice('Account created. You can now sign in.');
          setMode('login');
        }
      } catch {
        setError('Network error while creating account. Try again or continue as Guest.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Login
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (!authConfigured) {
      setError('Configure Supabase public env vars for live login, or continue as Guest.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ email: emailCheck.normalized, password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.user?.id) {
        setError('Invalid email or password. Please check your details and try again.');
        return;
      }
      setPassword('');
      onAuthSuccess({
        id: data.user.id,
        email: data.user.email || emailCheck.normalized,
        displayName: data.user.user_metadata?.display_name,
      });
    } catch {
      setError('Unable to sign in right now. Guest styling remains active.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>ACCOUNT &amp; SYNC</Text>
      <Text style={styles.title}>
        {mode === 'login' && 'Welcome back'}
        {mode === 'register' && 'Create your account'}
        {mode === 'forgot' && 'Reset password'}
      </Text>
      <Text style={styles.copy}>
        {authConfigured
          ? 'Connected to STYLIQ Auth (Adults 18+ only · Guest mode works anytime).'
          : 'Guest local mode active. Add EXPO_PUBLIC_SUPABASE_* env vars to enable account sync.'}
      </Text>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {notice ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="Email address"
        placeholderTextColor={LG.slate}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />

      {mode !== 'forgot' && (
        <View style={styles.passRow}>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder={
              mode === 'register'
                ? `Passphrase (${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} chars)`
                : 'Password'
            }
            placeholderTextColor={LG.slate}
            secureTextEntry={!showPass}
            maxLength={PASSWORD_MAX_LENGTH}
            style={[styles.input, { flex: 1, marginTop: 0 }]}
          />
          <TouchableOpacity onPress={() => setShowPass((v) => !v)} style={styles.togglePassBtn}>
            <Text style={styles.togglePassText}>{showPass ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {mode === 'register' && (
        <>
          <TextInput
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Confirm password"
            placeholderTextColor={LG.slate}
            secureTextEntry={!showPass}
            maxLength={PASSWORD_MAX_LENGTH}
            style={styles.input}
          />
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Display name (optional)"
            placeholderTextColor={LG.slate}
            maxLength={80}
            style={styles.input}
          />
          <TouchableOpacity
            onPress={() => setIsAdultConfirmed((v) => !v)}
            style={styles.checkRow}
          >
            <View style={[styles.checkbox, isAdultConfirmed && styles.checkboxChecked]}>
              {isAdultConfirmed ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
            <Text style={styles.checkLabel}>I confirm I am 18 years or older *</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setAcceptedTerms((v) => !v)}
            style={styles.checkRow}
          >
            <View style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}>
              {acceptedTerms ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
            <Text style={styles.checkLabel}>I accept the Terms of Service &amp; Privacy Notice *</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMarketingConsent((v) => !v)}
            style={styles.checkRow}
          >
            <View style={[styles.checkbox, marketingConsent && styles.checkboxChecked]}>
              {marketingConsent ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
            <Text style={[styles.checkLabel, { color: LG.slate }]}>
              Optional: send me style &amp; drop updates
            </Text>
          </TouchableOpacity>
        </>
      )}

      <TouchableOpacity
        onPress={handleSubmit}
        disabled={loading}
        style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
      >
        <Text style={styles.primaryBtnText}>
          {loading
            ? 'Working…'
            : mode === 'login'
            ? 'Sign in'
            : mode === 'register'
            ? 'Create account'
            : 'Send reset link'}
        </Text>
      </TouchableOpacity>

      <View style={styles.linksRow}>
        {mode !== 'login' ? (
          <TouchableOpacity onPress={() => setMode('login')}>
            <Text style={styles.linkText}>Back to Sign in</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity onPress={() => setMode('register')}>
              <Text style={styles.linkText}>Create account</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMode('forgot')}>
              <Text style={styles.linkTextMuted}>Forgot password?</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: LG.bg,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: LG.border,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: LG.sapphire,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: LG.ink,
    marginTop: 4,
  },
  copy: {
    fontSize: 12,
    lineHeight: 18,
    color: LG.slate,
    marginTop: 4,
  },
  errorBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: LG.redSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    fontSize: 12,
    color: LG.red,
    fontWeight: '600',
  },
  noticeBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: LG.greenSoft,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  noticeText: {
    fontSize: 12,
    color: LG.green,
    fontWeight: '600',
  },
  input: {
    marginTop: 10,
    height: 44,
    borderWidth: 1,
    borderColor: LG.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: LG.mist,
    color: LG.ink,
    fontSize: 13,
  },
  passRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  togglePassBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: LG.border,
    backgroundColor: LG.mist,
    justifyContent: 'center',
  },
  togglePassText: {
    fontSize: 12,
    fontWeight: '600',
    color: LG.ink,
  },
  checkRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: LG.sapphire,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: LG.bg,
  },
  checkboxChecked: {
    backgroundColor: LG.sapphire,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  checkLabel: {
    flex: 1,
    fontSize: 12,
    color: LG.ink,
  },
  primaryBtn: {
    marginTop: 14,
    height: 44,
    borderRadius: 999,
    backgroundColor: LG.sapphire,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    marginTop: 12,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: LG.border,
    backgroundColor: LG.mist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: LG.ink,
  },
  linksRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: LG.sapphire,
  },
  linkTextMuted: {
    fontSize: 12,
    fontWeight: '600',
    color: LG.slate,
  },
});
