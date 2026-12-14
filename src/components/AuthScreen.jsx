import React, { useState } from 'react';
import {
  Mail,
  Smartphone,
  ShieldCheck,
  KeyRound,
  UserPlus,
  LogIn,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  BookOpen,
  Clock,
  GraduationCap,
  ArrowRight,
  Lock,
} from 'lucide-react';
import ChakraCrest from './ChakraCrest';

export default function AuthScreen({ onAuthenticated }) {
  const [method, setMethod] = useState('email'); // 'email' | 'mobile' | 'gmail' | 'sarrthi'
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [gmailInput, setGmailInput] = useState('');
  const [sarrthiId, setSarrthiId] = useState('');
  const [sarrthiPasscode, setSarrthiPasscode] = useState('');
  const [sarrthiPortalToken, setSarrthiPortalToken] = useState('');

  // OTP Challenge state (Mobile / Gmail / Forgot Password)
  const [challengeId, setChallengeId] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');
  const [skipName, setSkipName] = useState('');

  // Personalization onboarding
  const [aspirantName, setAspirantName] = useState('');
  const [attemptYear, setAttemptYear] = useState('2027');
  const [serviceDream, setServiceDream] = useState('IAS · CSE 2027');
  const [stage, setStage] = useState('Integrated Prelims + Mains');
  const [optionalSubject, setOptionalSubject] = useState('History Optional');
  const [dailyGoalMin, setDailyGoalMin] = useState(420);

  const profilePayload = {
    aspirantName: aspirantName.trim() || undefined,
    attemptYear,
    serviceDream,
    stage,
    optionalSubject,
    dailyGoalMin: Number(dailyGoalMin) || 420,
  };

  async function postAuth(endpoint, payload) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({ ok: false, error: 'Unexpected server response.' }));
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Authentication failed.');
      }
      return json;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  function finishAuth(res) {
    if (!res?.authenticated || !res?.user) return;
    if (res.token) {
      localStorage.setItem('upsc.chakra.auth_token', res.token);
    }
    onAuthenticated(res.user, res.token);
  }

  async function handleSkipLogin(e) {
    e.preventDefault();
    const clean = skipName.trim();
    if (clean.length < 2) {
      setError('Enter at least 2 characters of your name to skip login and personalize.');
      return;
    }
    const res = await postAuth('guest', {
      name: clean,
      profile: { ...profilePayload, aspirantName: clean },
    });
    if (res?.authenticated) finishAuth(res);
  }

  async function handleEmailSubmit(e) {
    e.preventDefault();
    if (mode === 'register') {
      const res = await postAuth('register', {
        email,
        password,
        mobile,
        remember,
        profile: profilePayload,
      });
      finishAuth(res);
    } else if (mode === 'login') {
      const res = await postAuth('login', { email, password, remember });
      finishAuth(res);
    }
  }

  async function handleSendOtp(targetMethod, identifier, purpose = 'login') {
    const res = await postAuth('otp-send', { method: targetMethod, identifier, purpose });
    if (res) {
      setChallengeId(res.challengeId);
      setDevOtpHint(res.devPreviewOtp || '');
      setNotice(`6-digit SHA-256 OTP generated cleanly (${res.expiresInSec / 60}m validity).`);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    const res = await postAuth('otp-verify', {
      challengeId,
      otp: otpCode,
      remember,
      profile: profilePayload,
    });
    finishAuth(res);
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    const res = await postAuth('reset-password', {
      challengeId,
      otp: otpCode,
      newPassword: resetNewPwd,
    });
    if (res) {
      setMode('login');
      setChallengeId('');
      setOtpCode('');
      setDevOtpHint('');
      setResetNewPwd('');
      setNotice(res.message || 'Password reset complete. Sign in with your new password.');
    }
  }

  async function handleSarrthiSubmit(e) {
    e.preventDefault();
    const res = await postAuth('sarrthi-login', {
      sarrthiId,
      password: sarrthiPasscode,
      portalToken: sarrthiPortalToken,
      profile: profilePayload,
    });
    finishAuth(res);
  }

  const switchMethod = (m) => {
    setMethod(m);
    setMode('login');
    setChallengeId('');
    setOtpCode('');
    setDevOtpHint('');
    setError('');
    setNotice('');
  };

  return (
    <div className="auth-shell">
      {/* Left: Fancy Designer Showcase Panel */}
      <div className="auth-showcase">
        <div className="auth-showcase-inner">
          <ChakraCrest size={58} variant="light" />

          <div style={{ marginTop: 28 }}>
            <span className="hero-badge-gold">CSE 2027 · COMMAND CENTER</span>
            <h1 className="auth-hero-heading">
              Discipline Turns <br />
              <span>Syllabus Into Rank.</span>
            </h1>
            <p className="auth-hero-sub">
              Personalize your daily 2-module roadmap, unlock 541 chapter-split standard reference books,
              474 Vision-OCR course handouts, 5,220 UPSC PYQs, and <strong>Krishna Assistant</strong> —
              your all-in-one UPSC super agent.
            </p>
          </div>

          <div className="auth-gita-card">
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#fde68a', marginBottom: 4 }}>
              “योगः कर्मसु कौशलम्।” — Bhagavad Gita 2.50
            </div>
            <div style={{ fontSize: 12.5, color: '#e0e7ff', lineHeight: 1.55 }}>
              Excellence in action comes from calm daily consistency — automated 10:00 AM IST newspaper, PIB &amp; current affairs refresh, isolated progress vault, and zero-clutter execution.
            </div>
          </div>

          <div className="auth-stat-grid">
            <div className="auth-stat-box">
              <BookOpen size={17} color="#fde68a" />
              <strong>541 Chapters</strong>
              <span>Laxmikanth, Spectrum, Shankar, NCERTs</span>
            </div>
            <div className="auth-stat-box">
              <GraduationCap size={17} color="#34d399" />
              <strong>5,220+ PYQs</strong>
              <span>30-Yr Prelims, Mains &amp; History Opt</span>
            </div>
            <div className="auth-stat-box">
              <Clock size={17} color="#93c5fd" />
              <strong>10 AM IST Sync</strong>
              <span>Daily IE, PIB &amp; Budget</span>
            </div>
            <div className="auth-stat-box">
              <ShieldCheck size={17} color="#c4b5fd" />
              <strong>Encrypted Auth DB</strong>
              <span>scrypt + AES-256-GCM + HS256 JWT</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Designer Multi-Method Login & Personalization Panel */}
      <div className="auth-form-pane">
        <div className="auth-card">
          {/* Top Skip Login — Name-Only Personalization Bar */}
          <form onSubmit={handleSkipLogin} className="auth-skip-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <span className="tag tag-indigo" style={{ fontSize: 11 }}>
                <Sparkles size={11} /> Instant Entry · No Password Needed
              </span>
              <span className="small muted">Personalize your greeting &amp; roadmap in 1 click</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="text"
                className="input"
                style={{ flex: '1 1 180px' }}
                placeholder="Enter your name (e.g. Aditya)"
                aria-label="Your Name for Skip Login"
                value={skipName}
                onChange={(e) => setSkipName(e.target.value)}
                minLength={2}
                maxLength={48}
              />
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Skip Login <ArrowRight size={14} />
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--ink)' }}>
                {mode === 'register'
                  ? 'Create Your Personal Chakra Account'
                  : mode === 'forgot'
                  ? 'Reset Account Password'
                  : 'Welcome Back, Future Officer'}
              </h2>
              <p className="small muted" style={{ marginTop: 2 }}>
                Choose your preferred sign-in method &amp; personalize your study workspace
              </p>
            </div>
            <span className="tag tag-emerald" title="Isolated scrypt + AES-256-GCM credentials store">
              <Lock size={12} /> Isolated DB
            </span>
          </div>

          {/* 4 Standard Login Method Tabs */}
          <div className="auth-method-tabs" role="tablist" aria-label="Authentication methods">
            {[
              { id: 'email', label: 'Email', icon: Mail },
              { id: 'mobile', label: 'Mobile OTP', icon: Smartphone },
              { id: 'gmail', label: 'Gmail', icon: Sparkles },
              { id: 'sarrthi', label: 'Sarrthi ID', icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={method === tab.id}
                  className={`auth-method-tab ${method === tab.id ? 'active' : ''}`}
                  onClick={() => switchMethod(tab.id)}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="auth-alert auth-alert-error" role="alert">
              {error}
            </div>
          )}
          {notice && (
            <div className="auth-alert auth-alert-ok" role="status">
              <CheckCircle2 size={14} style={{ flexShrink: 0 }} />
              <span>
                {notice}
                {devOtpHint ? (
                  <>
                    {' '}
                    Verification Code: <strong className="mono">{devOtpHint}</strong>
                  </>
                ) : null}
              </span>
            </div>
          )}

          {/* METHOD 1: EMAIL & PASSWORD (+ REGISTER + FORGOT PASSWORD) */}
          {method === 'email' && mode !== 'forgot' && (
            <form onSubmit={handleEmailSubmit} className="stack" style={{ gap: 12 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 2 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : ''}`}
                  onClick={() => { setMode('login'); setError(''); setNotice(''); }}
                >
                  <LogIn size={13} /> Sign In
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : ''}`}
                  onClick={() => { setMode('register'); setError(''); setNotice(''); }}
                >
                  <UserPlus size={13} /> New Aspirant Signup
                </button>
              </div>

              <div className="form-field">
                <label>Email Address</label>
                <input
                  type="email"
                  required
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aspirant@example.com"
                />
              </div>

              <div className="form-field">
                <label>Password {mode === 'register' ? '(min 8 characters)' : ''}</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    className="input"
                    style={{ width: '100%', paddingRight: 38 }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      border: 0,
                      background: 'transparent',
                      cursor: 'pointer',
                      color: 'var(--muted)',
                    }}
                  >
                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="auth-personalize-box">
                  <div className="small" style={{ fontWeight: 700, marginBottom: 8, color: 'var(--primary)' }}>
                    Personalize Your Preparation Plan
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <input
                      className="input"
                      placeholder="Your Name (e.g. Aditya)"
                      value={aspirantName}
                      onChange={(e) => setAspirantName(e.target.value)}
                    />
                    <select className="select" style={{ maxWidth: '100%' }} value={serviceDream} onChange={(e) => setServiceDream(e.target.value)}>
                      <option value="IAS · CSE 2027">IAS · CSE 2027</option>
                      <option value="IPS · CSE 2027">IPS · CSE 2027</option>
                      <option value="IFS · CSE 2027">IFS · CSE 2027</option>
                      <option value="IAS · CSE 2028">IAS · CSE 2028</option>
                    </select>
                    <select className="select" style={{ maxWidth: '100%' }} value={stage} onChange={(e) => setStage(e.target.value)}>
                      <option value="Integrated Prelims + Mains">Integrated Prelims + Mains</option>
                      <option value="Foundation Beginner">Foundation Beginner</option>
                      <option value="Prelims Focused Sprint">Prelims Focused Sprint</option>
                      <option value="Mains & Interview Veteran">Mains &amp; Interview Veteran</option>
                    </select>
                    <select className="select" style={{ maxWidth: '100%' }} value={dailyGoalMin} onChange={(e) => setDailyGoalMin(Number(e.target.value))}>
                      <option value={360}>6h Daily Goal</option>
                      <option value={420}>7h Topper Goal</option>
                      <option value={480}>8h Intensive Goal</option>
                      <option value={600}>10h Full-Time</option>
                    </select>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  Keep me signed in (30d)
                </label>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: 12.5, padding: 0, cursor: 'pointer', color: 'var(--primary)', fontWeight: 600 }}
                  onClick={() => { setMode('forgot'); setChallengeId(''); setOtpCode(''); setDevOtpHint(''); setError(''); setNotice(''); }}
                >
                  Forgot Password?
                </button>
              </div>

              <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center', padding: '11px 16px' }} disabled={busy}>
                {busy ? 'Encrypting & Verifying...' : mode === 'register' ? 'Create Account & Launch Workspace' : 'Sign In Securely'}
                <ArrowRight size={15} />
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD OTP FLOW */}
          {method === 'email' && mode === 'forgot' && (
            <form onSubmit={handleResetPassword} className="stack" style={{ gap: 12 }}>
              <div className="form-field">
                <label>Registered Email Address</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="email"
                    required
                    className="input"
                    style={{ flex: 1 }}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aspirant@example.com"
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busy || !email}
                    onClick={() => handleSendOtp('email', email, 'reset')}
                  >
                    <KeyRound size={13} /> Send OTP
                  </button>
                </div>
              </div>

              {challengeId && (
                <>
                  <div className="form-field">
                    <label>6-Digit Verification OTP</label>
                    <input
                      className="input mono"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                    />
                  </div>
                  <div className="form-field">
                    <label>New Password (min 8 chars)</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      className="input"
                      value={resetNewPwd}
                      onChange={(e) => setResetNewPwd(e.target.value)}
                      placeholder="New strong password"
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    Reset Password &amp; Continue
                  </button>
                </>
              )}

              <button type="button" className="btn btn-sm" onClick={() => setMode('login')}>
                Back to Sign In
              </button>
            </form>
          )}

          {/* METHOD 2: MOBILE OTP LOGIN / ONBOARDING */}
          {method === 'mobile' && (
            <form onSubmit={handleVerifyOtp} className="stack" style={{ gap: 12 }}>
              <div className="form-field">
                <label>Mobile Number (+91 / 10-digit)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="tel"
                    required
                    className="input"
                    style={{ flex: 1 }}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 9876543210"
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busy || mobile.replace(/\D/g, '').length < 10}
                    onClick={() => handleSendOtp('mobile', mobile, 'login')}
                  >
                    Send OTP
                  </button>
                </div>
              </div>

              {challengeId && (
                <>
                  <div className="form-field">
                    <label>Enter 6-Digit Mobile OTP</label>
                    <input
                      className="input mono"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="6-digit OTP"
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <input
                      className="input"
                      placeholder="Your Name (optional)"
                      value={aspirantName}
                      onChange={(e) => setAspirantName(e.target.value)}
                    />
                    <select className="select" style={{ maxWidth: '100%' }} value={optionalSubject} onChange={(e) => setOptionalSubject(e.target.value)}>
                      <option value="History Optional">History Optional</option>
                      <option value="PSIR Optional">PSIR Optional</option>
                      <option value="Sociology Optional">Sociology Optional</option>
                      <option value="Geography Optional">Geography Optional</option>
                    </select>
                  </div>
                  <button type="submit" className="btn btn-emerald" style={{ justifyContent: 'center' }} disabled={busy}>
                    Verify OTP &amp; Enter Dashboard <ArrowRight size={15} />
                  </button>
                </>
              )}
            </form>
          )}

          {/* METHOD 3: GMAIL VERIFIED LOGIN */}
          {method === 'gmail' && (
            <form onSubmit={handleVerifyOtp} className="stack" style={{ gap: 12 }}>
              <div className="small muted">
                Verify with your Gmail address using an encrypted one-time verification code tied to your isolated UPSC Chakra profile.
              </div>
              <div className="form-field">
                <label>Gmail Address</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="email"
                    required
                    className="input"
                    style={{ flex: 1 }}
                    value={gmailInput}
                    onChange={(e) => setGmailInput(e.target.value)}
                    placeholder="yourname@gmail.com"
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busy || !gmailInput.includes('@')}
                    onClick={() => handleSendOtp('gmail', gmailInput, 'gmail')}
                  >
                    Verify Gmail
                  </button>
                </div>
              </div>

              {challengeId && (
                <>
                  <div className="form-field">
                    <label>6-Digit Gmail Verification Code</label>
                    <input
                      className="input mono"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="6-digit code"
                    />
                  </div>
                  <input
                    className="input"
                    placeholder="Preferred Display Name"
                    value={aspirantName}
                    onChange={(e) => setAspirantName(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }} disabled={busy}>
                    Continue with Gmail <ArrowRight size={15} />
                  </button>
                </>
              )}
            </form>
          )}

          {/* METHOD 4: SARRTHI IAS ID LOGIN */}
          {method === 'sarrthi' && (
            <form onSubmit={handleSarrthiSubmit} className="stack" style={{ gap: 12 }}>
              <div className="small muted">
                Sign in with your Sarrthi IAS registered Email / Student Phone / Roll ID. Credentials are AES-256-GCM encrypted in our isolated Auth DB.
              </div>
              <div className="form-field">
                <label>Sarrthi Student ID / Registered Email or Phone</label>
                <input
                  required
                  className="input"
                  value={sarrthiId}
                  onChange={(e) => setSarrthiId(e.target.value)}
                  placeholder="e.g. SARRTHI-2027-XXXX or registered email"
                />
              </div>
              <div className="form-field">
                <label>Account Passcode</label>
                <input
                  type="password"
                  className="input"
                  value={sarrthiPasscode}
                  onChange={(e) => setSarrthiPasscode(e.target.value)}
                  placeholder="Set or enter passcode (min 6 chars)"
                />
              </div>
              <div className="form-field">
                <label>Optional PenPencil Bearer JWT (auto-links live batches)</label>
                <input
                  className="input mono"
                  value={sarrthiPortalToken}
                  onChange={(e) => setSarrthiPortalToken(e.target.value)}
                  placeholder="Optional: paste portal TOKEN for live sync"
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }} disabled={busy}>
                Sign In with Sarrthi ID <ArrowRight size={15} />
              </button>
            </form>
          )}

          <div className="auth-footer-note">
            Credentials hashed via <code>scrypt (N=16384)</code> · PII encrypted via <code>AES-256-GCM</code> · Sessions signed via <code>HS256 JWT</code>
          </div>
        </div>
      </div>
    </div>
  );
}
