import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { A, B, BRAND } from '../brand';
import { getDB, update } from '../store';
import { go, href } from '../router';

export function Logo({ size }: { size?: number }) {
  return (
    <svg viewBox="0 0 34 42" role="img" aria-label={B} style={size ? { width: size } : undefined}>
      <title>{B}</title>
      <path d="M7 9l10 25L27 9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17" cy="34" r="2.2" fill="currentColor" />
      <circle cx="7" cy="9" r="1.6" fill="currentColor" />
      <circle cx="27" cy="9" r="1.6" fill="currentColor" />
    </svg>
  );
}

/* ---------- toast ---------- */
const ToastCtx = createContext<(t: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

/* ---------- sign-in ---------- */
const SignInCtx = createContext<(next?: string) => void>(() => {});
export const useSignIn = () => useContext(SignInCtx);

export function Providers({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState('');
  const timer = useRef<number>();
  const say = useCallback((t: string) => {
    setToast(t);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 3200);
  }, []);
  const [signIn, setSignIn] = useState<{ next: string } | null>(null);
  const open = useCallback((next = '/workspace') => {
    if (getDB().user?.verified) go(next);
    else setSignIn({ next });
  }, []);
  return (
    <ToastCtx.Provider value={say}>
      <SignInCtx.Provider value={open}>
        {children}
        {signIn && <SignInModal next={signIn.next} onClose={() => setSignIn(null)} />}
        <p className="toast" role="status" hidden={!toast}>
          {toast}
        </p>
      </SignInCtx.Provider>
    </ToastCtx.Provider>
  );
}

function SignInModal({ next, onClose }: { next: string; onClose: () => void }) {
  const say = useToast();
  const [stage, setStage] = useState<'start' | 'details' | 'code'>('start');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState('');
  const [err, setErr] = useState('');
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [onClose]);
  useEffect(() => first.current?.focus(), [stage]);

  const sendCode = () => {
    if (!name.trim()) return setErr('Enter your name.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.');
    const c = String(Math.floor(100000 + Math.random() * 900000));
    setSent(c);
    setErr('');
    setStage('code');
    say(`Demo: your code is ${c}`);
  };
  const verify = () => {
    if (code.trim() !== sent) return setErr('That code is not right. Check it and try again.');
    update((d) => {
      d.user = { name: name.trim(), email: email.trim(), verified: true };
    });
    onClose();
    go(next);
    say(`Welcome, ${name.trim().split(' ')[0]}.`);
  };

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog arrive" role="dialog" aria-modal="true" aria-labelledby="signin-title">
        <button className="close" onClick={onClose} aria-label="Close">
          ×
        </button>
        {stage === 'start' && (
          <>
            <div className="step">Step 1 of 2</div>
            <h2 id="signin-title">Sign in to {B}</h2>
            <p>Start a conversation with {A}. Your projects, Vault and connections stay in your account.</p>
            <button className="google" onClick={() => setStage('details')}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
              Continue with Google
            </button>
            <p className="note" style={{ marginTop: 14 }}>
              Demo: no real Google account is used. You'll enter a name and email instead.
            </p>
          </>
        )}
        {stage === 'details' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendCode();
            }}
          >
            <div className="step">Step 1 of 2</div>
            <h2 id="signin-title">Your details</h2>
            <label htmlFor="nm">Name</label>
            <input ref={first} id="nm" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <label htmlFor="em">Email</label>
            <input id="em" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <button className="cta">Send code</button>
            <p className="error">{err}</p>
          </form>
        )}
        {stage === 'code' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verify();
            }}
          >
            <div className="step">Step 2 of 2</div>
            <h2 id="signin-title">Check your email</h2>
            <p>Enter the six-digit code sent to {email}. It expires in 15 minutes.</p>
            <p className="note">
              Demo code: <span className="code-hint">{sent}</span>
            </p>
            <label htmlFor="cd">Verification code</label>
            <input
              ref={first}
              id="cd"
              className="field"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            <button className="cta">Verify</button>
            <p className="error">{err}</p>
            <button type="button" className="link-btn" style={{ fontSize: 14 }} onClick={sendCode}>
              Send a new code
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ---------- app header (signed-in pages) ---------- */
const NAV: [string, string][] = [
  ['/workspace', 'Workspace'],
  ['/projects', 'Projects'],
  ['/vault', 'Vault'],
  ['/connections', 'Connections'],
  ['/account', 'Account'],
];

export function AppHeader({ route }: { route: string }) {
  const user = getDB().user;
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [route]);
  return (
    <header className="app-header">
      <details className="app-menu" ref={ref}>
        <summary aria-label="Menu">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M3 6h14M3 10h14M3 14h14" />
          </svg>
        </summary>
        <nav className="app-menu-panel" aria-label="App">
          {NAV.map(([p, l]) => (
            <a key={p} href={href(p)} aria-current={route.startsWith(p) ? 'page' : undefined}>
              {l}
            </a>
          ))}
          <hr />
          <a href={href('/about')}>About {B}</a>
        </nav>
      </details>
      <a className="brand-word" href={href('/workspace')} aria-label={`${B} workspace`}>
        <Logo />
        {B}
      </a>
      <div className="app-right">
        <span className="hide-sm" style={{ color: 'var(--muted)' }}>
          {user?.name}
        </span>
        <a href={href('/workspace?new=1')} className="link-btn">
          New chat
        </a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>
        Copyright © {BRAND.year} {B}
      </span>
      <span>
        <a href={href('/about')}>About {B} and {A}</a>
        <a href={href('/privacy')}>Privacy policy</a>
        <a href={href('/terms')}>Terms of service</a>
      </span>
    </footer>
  );
}
