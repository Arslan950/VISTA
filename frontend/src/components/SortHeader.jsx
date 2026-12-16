import React from 'react';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
export function SortHeader({ label, active, direction, onClick, align = 'left' }) {
    const Icon = !active ? ChevronsUpDownIcon : direction === 'asc' ? ArrowUpIcon : ArrowDownIcon;
    return (<button type="button" onClick={onClick} aria-label={`Sort by ${label}${active ? `, currently ${direction === 'asc' ? 'ascending' : 'descending'}` : ''}`} className={`inline-flex items-center gap-1 rounded-md py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${align === 'right' ? 'justify-end' : ''} ${active ? 'text-fg' : 'text-muted hover:text-fg'}`}>
      
      {label}
      <Icon className={`h-3.5 w-3.5 ${active ? 'text-primary' : ''}`}/>
    </button>);
}
