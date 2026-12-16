import React from 'react';
import { MenuIcon, LogOutIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export function TopBar({ title, onMenuClick, menuLabel, menuExpanded }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-canvas/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label={menuLabel}
        aria-expanded={menuExpanded}
        className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <MenuIcon className="h-5 w-5" />
      </button>

      <h1 className="truncate text-lg font-semibold text-fg sm:text-xl">{title}</h1>

      <button
        type="button"
        onClick={handleLogout}
        aria-label="Log out"
        className="ml-auto inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <LogOutIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Log out</span>
      </button>
    </header>
  );
}