'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState, useRef } from 'react';
import { signIn } from 'next-auth/react';
import { ArrowRight, CalendarDays, Cloud, Receipt, ShieldCheck, Wallet } from 'lucide-react';
const Tab = dynamic(() => import('../src/App'), { ssr: false, loading: () => <main className="p-8 text-paper">Loading your tab…</main> });

const examples = [
  {id:'family',label:'Family',name:'FAMILY TAB',items:[['NETFLIX AD-FREE',499],['JIOHOTSTAR',299],['YOUTUBE PREMIUM',149],['SPOTIFY PREMIUM',139]],stamp:'FREE-TRIAL NINJA'},
  {id:'student',label:'Student',name:'STUDENT TAB',items:[['YOUTUBE PREMIUM',149],['SPOTIFY PREMIUM',139],['JIOHOTSTAR',299]],stamp:'THE SMART STACK'},
  {id:'builder',label:'AI power-user',name:'BUILDERS TAB',items:[['AI CHAT PRO',1999],['GITHUB COPILOT',1000],['NETFLIX AD-FREE',499],['SPOTIFY PREMIUM',139]],stamp:'PRODUCTIVITY TAX'},
] as const;
const money = (value:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value);

export default function Page() {
  const [mode, setMode] = useState<'loading' | 'landing' | 'guest' | 'member'>('loading');
  const [profile, setProfile] = useState<{name?: string | null; email?: string | null} | null>(null);
  const [authMode, setAuthMode] = useState<'signup' | 'login' | null>(null);
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [exampleIndex,setExampleIndex]=useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const id=window.setInterval(()=>setExampleIndex(index=>(index+1)%examples.length),6000);
    return()=>window.clearInterval(id);
  },[]);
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
  const example=examples[exampleIndex];
  const exampleTotal=example.items.reduce((sum,[,price])=>sum+price,0);
  return <><main className="landing">
    <header className="landing-nav"><a href="/" className="quiet-brand"><Receipt aria-hidden="true"/> THE TAB</a><button className="workspace-primary" onClick={() => setAuthMode("signup")}>Sign up</button></header>
    <section className="landing-hero">
      <div className="landing-copy"><span className="landing-kicker">YOUR SUBSCRIPTIONS. IN ONE PLACE.</span><h1>Your digital life.<br/><span>Itemized.</span></h1><p>Netflix. AI tools. Gym memberships. The little charges you barely notice. Put them all on one receipt and see what they really cost.</p><div className="landing-actions"><button className="workspace-primary" onClick={start}>Create my free receipt <ArrowRight size={18}/></button><button className="account-button" onClick={() => setAuthMode("login")}>Log in</button></div><small><ShieldCheck size={16}/> No sign-up or bank connection required to create a receipt.</small></div>
      <div className="landing-demo vibrant-demo" aria-label="Example subscription receipt">
        <div className="demo-printer" aria-hidden="true"><span/></div>
        <div className="demo-selector" role="group" aria-label="Receipt examples">{examples.map((entry,index)=><button key={entry.id} aria-pressed={exampleIndex===index} onClick={()=>setExampleIndex(index)}>{entry.label}</button>)}</div>
        <div key={example.id} className="thermal-paper landing-paper">
          <header className="demo-receipt-heading"><h2>THE TAB</h2><p>2026 DIGITAL LIFE AUDIT</p></header>
          <div className="demo-meta"><span>NAME: {example.name}</span><span>EXAMPLE</span><span>WAGE: ₹480/HR</span><span>{example.items.length} ACTIVE</span></div>
          <div className="demo-rule"/><div className="landing-line demo-muted"><span>ITEM</span><span>MONTHLY</span></div>
          {example.items.map(([name,price]) => <div className="landing-line" key={name}><span>{name}</span><strong>{money(price)}</strong></div>)}
          <div className="demo-rule"/><div className="landing-line demo-burn"><strong>MONTHLY BURN</strong><strong>{money(exampleTotal)}</strong></div><div className="landing-line"><span>ANNUAL TOTAL</span><strong>{money(exampleTotal*12)}</strong></div><div className="landing-line demo-red"><span>10-YR COST (8% INV)</span><strong>{money(exampleTotal*(Math.pow(1+.08/12,120)-1)/(.08/12))}</strong></div><div className="landing-line"><span>WORK TIME / YEAR</span><span>{(exampleTotal*12/480/8).toFixed(1)} DAYS</span></div>
          <div className="demo-rule"/><div className="demo-muted">BIGGEST OFFENDER</div><div className="landing-line"><strong>{[...example.items].sort((a,b)=>b[1]-a[1])[0][0]}</strong><strong>{money(Math.max(...example.items.map(([,price])=>price)))}/MO</strong></div><div className="demo-rule"/>
          <div className="demo-verdict"><strong>{example.stamp}</strong></div><p className="demo-caption">One receipt. Every little monthly "why did I pay for that?"</p>
          <svg className="demo-barcode" viewBox="0 0 240 32" aria-hidden="true">{Array.from({length:65},(_,i)=><rect key={i} x={i*3.65} y="0" width={i%4===0?2.8:1.3} height="32" fill="currentColor"/>)}</svg><p className="demo-caption demo-muted">REF-2026-DRIP · KEEP FOR YOUR RECORDS</p>
        </div>
        
      </div>
    </section>
    <div className="landing-proof" aria-label="The Tab features"><span><strong>67</strong> ready-made services</span><span><strong>8</strong> spending categories</span><span><strong>₹0</strong> to start</span><span><strong>100%</strong> manual-first</span></div>
    <section className="landing-benefits"><div className="landing-kicker">MORE WITH A FREE ACCOUNT</div><h2>Make every subscription count.</h2><div className="landing-features">{[{Icon:Wallet,title:'Spending dashboard',copy:'Track monthly and annual costs in one workspace.'},{Icon:CalendarDays,title:'Renewals & savings',copy:'Plan upcoming payments and explore savings goals.'},{Icon:Cloud,title:'Cloud backup',copy:'Save and restore your tab across devices.'}].map(({Icon,title,copy}) => <article key={title}><Icon size={24} aria-hidden="true"/><h3>{title}</h3><p>{copy}</p></article>)}</div><button className="workspace-primary" onClick={() => setAuthMode("signup")}>Get your free account <ArrowRight size={18}/></button></section>
    <section className="landing-benefits"><span className="landing-kicker">HOW IT WORKS</span><h2>Three steps. One tab.</h2><div className="landing-features">{[['01','Pick your subscriptions','Add the services you pay for and adjust their prices.'],['02','Print your receipt','See the monthly burn and what it costs you every year.'],['03','Keep what matters','Slash unused services and plan your renewals.']].map(([n,title,copy])=><article key={n}><span className="landing-kicker">{n}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section><section className="landing-benefits"><span className="pro-badge">PRO · COMING SOON</span><h2>More control over your tab.</h2><p className="text-mute mb-5">Planned premium tools from ₹49/month or ₹399/year. Your free receipt stays free.</p><a className="account-button" href="/pricing">Compare Free and Pro</a></section><section className="landing-benefits"><h2>Frequently asked questions</h2>{[['Do I need an account?','No. Create and share your receipt without signing in.'],['Do I need to connect my bank?','No. Manual tracking works without a bank connection.'],['Is Tab Pro available?','Not yet. Premium features and checkout are planned.']].map(([q,a])=><details className="quiet-details mb-3" key={q}><summary>{q}</summary><p className="text-mute">{a}</p></details>)}<button className="workspace-primary mt-5" onClick={start}>Create my free receipt <ArrowRight size={18}/></button></section><footer className="landing-footer">The Tab · Your money, your rules.</footer>
  </main>{authDialog}</>;
}
