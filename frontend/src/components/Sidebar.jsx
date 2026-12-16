import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3Icon, CheckSquareIcon, HouseIcon, MailIcon, XIcon, Boxes, ReceiptText } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../contexts/AuthContext';
import { getInitials } from '../utils/format';
const navItems = [
  { to: '/home', label: 'Home', icon: HouseIcon, match: ['/home'] },
  { to: '/sales', label: 'Sales', icon: BarChart3Icon, match: ['/sales'] },
  { to: '/mails', label: 'Mails', icon: MailIcon, match: ['/mails', '/mail/'] },
  { to: '/tasks', label: 'Tasks', icon: CheckSquareIcon, match: ['/tasks'] },
  { to: '/billing', label: 'Billing', icon: ReceiptText, match: ['/billing'] },
  { to: '/inventory', label: 'Inventory', icon: Boxes, match: ['/inventory'] }

];
const EASE = [0.23, 1, 0.32, 1];
const tooltipClass = 'pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-fg opacity-0 shadow-pop transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100';
export function Sidebar({ variant, collapsed, open = false, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isCollapsed = variant === 'desktop' && collapsed;
  
  useEffect(() => {
    if (variant !== 'mobile' || !open)
      return;
    const onKey = (e) => {
      if (e.key === 'Escape')
        onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [variant, open, onClose]);


  const content = <div className="flex h-full flex-col">
    <div className={`flex h-16 shrink-0 items-center border-b border-line ${isCollapsed ? 'justify-center px-2' : 'justify-between px-5'}`}>

      <Link to="/home" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label="Vista home">

        <Logo size={26} />
        {!isCollapsed && <span className="text-lg font-semibold tracking-tight text-fg">Vista</span>}
      </Link>
      {variant === 'mobile' &&
        <button type="button" onClick={onClose} aria-label="Close menu" className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">

          <XIcon className="h-5 w-5" />
        </button>}
    </div>

    <nav aria-label="Main" className="flex-1 space-y-1 p-3">
      {navItems.map(({ to, label, icon: Icon, match }) => {
        const active = match.some((m) => location.pathname.startsWith(m));
        return (<Link key={to} to={to} aria-current={active ? 'page' : undefined} aria-label={isCollapsed ? label : undefined} className={`group relative flex h-10 items-center gap-3 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isCollapsed ? 'justify-center' : 'px-3'} ${active ? 'bg-primary/15 text-primary' : 'text-muted hover:bg-surface-2 hover:text-fg'}`}>

          <Icon className="h-[18px] w-[18px] shrink-0" />
          {!isCollapsed && <span className="truncate">{label}</span>}
          {isCollapsed && <span className={tooltipClass}>{label}</span>}
        </Link>);
      })}
    </nav>

    <div className="border-t border-line p-3 hover:bg-slate-100/10 duration-200 cursor-pointer" onClick={(e) => {
      e.preventDefault()
      e.stopPropagation()
      navigate("/profile")
    }}>
      <div className={`flex items-center gap-3 ${isCollapsed ? 'flex-col' : 'px-1'}`}>
        <div className='flex items-center gap-x-2'>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-semibold text-primary" aria-hidden="true">

            {user ? getInitials(user.fullName ?? user.name) : ''}
          </span>
          {!isCollapsed &&
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-fg">{user?.fullName ?? user?.name}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>}
        </div>
      </div>
    </div>
  </div>;
  if (variant === 'mobile') {
    return (<AnimatePresence>
      {open &&
        <>
          <motion.div className="fixed inset-0 z-40 bg-black/70 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }} onClick={onClose} />

          <motion.aside className="fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-surface lg:hidden" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.25, ease: EASE }}>

            {content}
          </motion.aside>
        </>}
    </AnimatePresence>);
  }
  return (<motion.aside className="relative hidden h-full shrink-0 border-r border-line bg-surface lg:block" initial={false} animate={{ width: collapsed ? 76 : 248 }} transition={{ duration: 0.25, ease: EASE }}>

    {content}
  </motion.aside>);
}
