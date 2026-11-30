'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState, useRef } from 'react';
import { signIn } from 'next-auth/react';
import { ArrowRight, CalendarDays, Cloud, Receipt, ShieldCheck, Wallet } from 'lucide-react';
const Tab = dynamic(() => import('../src/App'), { ssr: false, loading: () => <main className="p-8 text-paper">Loading your tab…</main> });

export default function Page() {
  const [mode, setMode] = useState<'loading' | 'landing' | 'guest' | 'member'>('loading');
  const [profile, setProfile] = useState<{name?: string | null; email?: string | null} | null>(null);
  const [authMode, setAuthMode] = useState<'signup' | 'login' | null>(null);
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (authMode && !dialog.current?.open) dialog.current?.showModal(); else if (!authMode && dialog.current?.open) dialog.current.close(); }, [authMode]);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(window.location.search);
    const guest = params.has('guest') || [...params.keys()].some(key => key !== 'currency');
    fetch('/api/auth/session', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Session unavailable');
        const session = await response.json();
        setProfile(session?.user ?? null);
        setMode(session?.user ? 'member' : guest ? 'guest' : 'landing');
      })
      .catch(() => { if (!controller.signal.aborted) setMode(guest ? 'guest' : 'landing'); });
    return () => controller.abort();
  }, []);
  async function continueGoogle() {
    setBusy(true); setAuthError('');
    try {
      const currency = new URLSearchParams(window.location.search).get('currency');
      await signIn('google', { redirectTo: currency ? '/?currency=' + encodeURIComponent(currency) : '/' });
    } catch { setAuthError('Unable to connect to Google. Please try again.'); setBusy(false); }
  }
  const authDialog = <dialog ref={dialog} className="tab-auth-dialog" onCancel={() => setAuthMode(null)} onClick={event => { if (event.target === event.currentTarget) setAuthMode(null); }}>
    <div className="tab-auth-content"><button className="auth-close" aria-label="Close" onClick={() => setAuthMode(null)}>×</button><span className="landing-kicker">THE TAB</span><h2>{authMode === 'login' ? 'Welcome back.' : 'Make it yours.'}</h2><p>{authMode === 'login' ? 'Sign in to your subscription workspace.' : 'Create a free account to unlock your dashboard, renewals and cloud backup.'}</p><button className="workspace-primary auth-google" disabled={busy} onClick={continueGoogle}>{busy ? 'Connecting…' : 'Continue with Google'}</button>{authError && <p role="alert">{authError}</p>}<button className="auth-switch" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>{authMode === 'login' ? 'New here? Sign up' : 'Already have an account? Log in'}</button><small>No password or bank connection required.</small></div>
  </dialog>;
  if (mode === 'loading') return <main className="p-8 text-paper" role="status">Loading The Tab…</main>;
  if (mode === 'guest' || mode === 'member') return <><Tab guest={mode === 'guest'} profile={profile} onSignup={() => setAuthMode('signup')} />{authDialog}</>;
  function start() {
    const url = new URL(window.location.href);
    url.searchParams.set('guest', '1');
    window.history.replaceState({}, '', url);
    setMode('guest');
  }
  return <><main className="landing">
    <header className="landing-nav"><a href="/" className="quiet-brand"><Receipt aria-hidden="true"/> THE TAB</a><button className="workspace-primary" onClick={() => setAuthMode("signup")}>Sign up</button></header>
    <section className="landing-hero">
      <div className="landing-copy"><span className="landing-kicker">YOUR SUBSCRIPTIONS. IN ONE PLACE.</span><h1>Small payments.<br/><span>Big picture.</span></h1><p>See what your digital life really costs. Build a receipt of your subscriptions, spot unnecessary spending and take control of your monthly budget.</p><div className="landing-actions"><button className="workspace-primary" onClick={start}>Create my free receipt <ArrowRight size={18}/></button><button className="account-button" onClick={() => setAuthMode("login")}>Log in</button></div><small><ShieldCheck size={16}/> No sign-up or bank connection required to create a receipt.</small></div>
      <div className="landing-demo" aria-label="Example subscription receipt"><div className="thermal-paper landing-paper"><span>THE TAB / SAMPLE</span><h2>Your monthly receipt</h2>{[['Netflix','₹499'],['Spotify','₹139'],['Cloud storage','₹130'],['Other subscriptions','₹699']].map(([name,price]) => <div className="landing-line" key={name}><span>{name}</span><strong>{price}</strong></div>)}<div className="landing-total"><span>TOTAL / MONTH</span><strong>₹1,467</strong></div><p>₹17,604 per year</p></div></div>
    </section>
    <section className="landing-benefits"><div className="landing-kicker">MORE WITH A FREE ACCOUNT</div><h2>Make every subscription count.</h2><div className="landing-features">{[{Icon:Wallet,title:'Spending dashboard',copy:'Track monthly and annual costs in one workspace.'},{Icon:CalendarDays,title:'Renewals & savings',copy:'Plan upcoming payments and explore savings goals.'},{Icon:Cloud,title:'Cloud backup',copy:'Save and restore your tab across devices.'}].map(({Icon,title,copy}) => <article key={title}><Icon size={24} aria-hidden="true"/><h3>{title}</h3><p>{copy}</p></article>)}</div><button className="workspace-primary" onClick={() => setAuthMode("signup")}>Get your free account <ArrowRight size={18}/></button></section>
    <footer className="landing-footer">The Tab · Your money, your rules.</footer>
  </main>{authDialog}</>;
}
