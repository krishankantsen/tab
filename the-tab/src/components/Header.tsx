import { Receipt, Settings } from 'lucide-react';

interface HeaderProps {
  onHome: () => void;
  onAccount: () => void;
}

/** Minimal brand bar. Workspace navigation is owned by App. */
export function Header({ onHome, onAccount }: HeaderProps) {
  return <header className="quiet-header">
    <div className="quiet-header-inner">
      <button type="button" onClick={onHome} className="quiet-brand" aria-label="The Tab home">
        <Receipt size={22} aria-hidden="true" /> <span>The Tab</span>
      </button>
      <button type="button" className="quiet-settings" onClick={onAccount} aria-label="Account settings">
        <Settings size={18} aria-hidden="true" /> <span>Settings</span>
      </button>
    </div>
  </header>;
}
