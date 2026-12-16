import React from 'react';
const toneClasses = {
    danger: 'bg-danger/10 text-danger ring-danger/25',
    warning: 'bg-warning/10 text-warning ring-warning/25',
    success: 'bg-primary/10 text-primary ring-primary/25',
    info: 'bg-info/10 text-info ring-info/25',
    neutral: 'bg-surface-2 text-muted ring-line'
};
export function Badge({ tone, children, dot = false }) {
    return (<span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${toneClasses[tone]}`}>
      
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true"/>}
      {children}
    </span>);
}
