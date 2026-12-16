import React from 'react';
import { Link } from 'react-router-dom';
import { UrgencyBadge } from './UrgencyBadge';
import { formatMailDate, getInitials } from '../utils/format';
export const MAIL_GRID = 'md:grid-cols-[minmax(0,1.1fr)_120px_minmax(0,2fr)_130px]';
export function MailRow({ mail }) {
    return (<li>
      <Link to={`/mail/${mail.id}`} state={{ mail }} className={`group block px-4 py-4 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary md:grid md:items-center md:gap-4 md:px-5 md:py-3.5 ${MAIL_GRID}`}>
        
        {/* Mobile */}
        <div className="md:hidden">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-sm font-medium text-fg">{mail.fromName}</p>
            <UrgencyBadge score={mail.urgency}/>
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-fg/80">{mail.subject}</p>
          <p className="mt-1.5 text-xs text-muted">{formatMailDate(mail.date)}</p>
        </div>

        {/* Desktop */}
        <div className="hidden min-w-0 items-center gap-3 md:flex">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-muted group-hover:bg-line" aria-hidden="true">
            
            {getInitials(mail.fromName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-fg">{mail.fromName}</p>
            <p className="truncate text-xs text-muted">{mail.fromEmail}</p>
          </div>
        </div>
        <p className="hidden text-sm tabular-nums text-muted md:block">{formatMailDate(mail.date)}</p>
        <p className="hidden truncate text-sm text-fg md:block">{mail.subject}</p>
        <div className="hidden justify-end md:flex">
          <UrgencyBadge score={mail.urgency}/>
        </div>
      </Link>
    </li>);
}
