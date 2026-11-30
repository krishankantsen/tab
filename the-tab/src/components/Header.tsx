import { Receipt, UserRound } from 'lucide-react';
interface HeaderProps {
  onHome: () => void;
  onAccount: () => void;
  guest?: boolean;
  profile?: { name?: string | null; email?: string | null } | null;
}
/** Account entry point adapts to the authenticated session. */
export function Header({ onHome, onAccount, guest, profile }: HeaderProps) {
  return <header className="quiet-header"><div className="quiet-header-inner">
    <button type="button" onClick={onHome} className="quiet-brand" aria-label="The Tab home"><Receipt size={22} aria-hidden="true"/> <span>The Tab</span></button>
    {guest ? <button type="button" className="workspace-primary header-signup" onClick={onAccount}>Sign up</button> : <button type="button" className="header-profile" onClick={onAccount} aria-label="Your profile and settings" title={profile?.name || 'Your account'}>{(profile?.name || profile?.email)?.trim().charAt(0).toUpperCase() || <UserRound size={19}/>}</button>}
  </div></header>;
}
