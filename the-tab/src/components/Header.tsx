import { useEffect, useRef, useState } from 'react';
import { signOut } from 'next-auth/react';
import { CreditCard, Download, LogOut, Receipt, UserRound } from 'lucide-react';

interface HeaderProps {
  onHome: () => void;
  onAccount: () => void;
  guest?: boolean;
  profile?: { name?: string | null; email?: string | null; image?: string | null } | null;
}

/** A single accessible account control replaces the old settings link. */
export function Header({ onHome, onAccount, guest, profile }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return <header className="quiet-header"><div className="quiet-header-inner">
    <button type="button" onClick={onHome} className="quiet-brand" aria-label="The Tab home"><Receipt size={22} aria-hidden="true"/> <span>The Tab</span></button>
    {guest ? <button type="button" className="workspace-primary header-signup" onClick={onAccount}>Sign up</button> :
      <div className="relative" ref={menuRef}>
        <button type="button" className="header-profile overflow-hidden" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label="Open account menu" title={profile?.name || 'Your account'}>
          {profile?.image ? <img src={profile.image} alt="" width="42" height="42" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : (profile?.name || profile?.email)?.trim().charAt(0).toUpperCase() || <UserRound size={19}/>}
        </button>
        {open && <nav aria-label="Account links" className="profile-menu">
          <div className="profile-menu-person"><strong>{profile?.name || 'Your account'}</strong><span>{profile?.email}</span></div>
          <button onClick={() => { setOpen(false); onAccount(); }}><UserRound size={17}/> Account</button>
          <a href="/billing"><CreditCard size={17}/> Billing</a>
          <button onClick={() => { setOpen(false); onAccount(); window.setTimeout(() => document.getElementById('export-data')?.focus(), 50); }}><Download size={17}/> Export data</button>
          <button onClick={() => void signOut({redirectTo:'/'})}><LogOut size={17}/> Log out</button>
        </nav>}
      </div>}
  </div></header>;
}
