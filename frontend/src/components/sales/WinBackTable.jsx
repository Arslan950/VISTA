import React, { useState } from 'react';
import { LockIcon, SparklesIcon, UserCheckIcon } from 'lucide-react';
import { ChartCard } from '../ChartCard';
import { Badge } from '../Badge';
import { EmptyState } from '../EmptyState';
import { formatCurrency } from '../../utils/format';
import { WinBackModal } from './WinBackModal';

function daysTone(days) {
    if (days >= 120) return 'text-danger';
    if (days >= 90) return 'text-warning';
    return 'text-fg';
}

export function WinBackTable({ customers = [] }) {
    const atStake = customers.reduce((sum, customer) => sum + customer.totalSpent, 0);
    const [selectedCustomer, setSelectedCustomer] = useState(null);

    return (<ChartCard title="Inactive win-back customers" subtitle={`${customers.length} customers · ${formatCurrency(atStake)} lifetime spend`}>
      {customers.length === 0 ? <EmptyState icon={UserCheckIcon} title="Everyone’s active" description="No customers have gone inactive recently."/> :
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="border-b border-line text-left text-xs text-muted"><th scope="col" className="px-5 pb-3 font-medium">Customer Name</th><th scope="col" className="px-3 pb-3 font-medium">Email</th><th scope="col" className="px-3 pb-3 text-right font-medium">Days Inactive</th><th scope="col" className="px-3 pb-3 text-right font-medium">Total Spent</th><th scope="col" className="px-3 pb-3 font-medium">Segment</th><th scope="col" className="px-5 pb-3 text-right font-medium"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line/60">
              {customers.map((customer) => <tr key={customer.id ?? customer.email}>
                <td className="whitespace-nowrap px-5 py-3 font-medium text-fg">{customer.name}</td>
                <td className="whitespace-nowrap px-3 py-3 text-muted">{customer.email}</td>
                <td className={`px-3 py-3 text-right font-medium tabular-nums ${daysTone(customer.daysInactive)}`}>{customer.daysInactive}</td>
                <td className="px-3 py-3 text-right tabular-nums text-fg">{formatCurrency(customer.totalSpent, { decimals: 2 })}</td>
                <td className="px-3 py-3"><Badge tone={customer.segment === 'repeat' ? 'success' : 'neutral'}>{customer.segment === 'repeat' ? 'Repeat' : 'One-Time'}</Badge></td>
                <td className="px-5 py-3 text-right">
                  {customer.isBlocked ?
                    <span title={customer.blockReason || 'Customer has an unreplied support email'}>
                      <Badge tone="danger"><LockIcon className="h-3 w-3" /> Blocked: Open Ticket</Badge>
                    </span> :
                    <button type="button" onClick={() => setSelectedCustomer(customer)} className="inline-flex items-center gap-1.5 rounded-lg border border-primary/35 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><SparklesIcon className="h-3.5 w-3.5" /> Generate win-back</button>}
                </td>
              </tr>)}
            </tbody>
          </table>
        </div>}
      {selectedCustomer && !selectedCustomer.isBlocked && <WinBackModal customer={selectedCustomer} onClose={() => setSelectedCustomer(null)} />}
    </ChartCard>);
}
