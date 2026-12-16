import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChartCard } from '../ChartCard';
import { formatCurrency, formatNumber } from '../../utils/format';

const options = [{ value: 'revenue', label: 'Revenue' }, { value: 'units', label: 'Units' }];

export function TopProductsLeaderboard({ products = [] }) {
    const [metric, setMetric] = useState('revenue');
    const ranked = useMemo(() => [...products].sort((a, b) => b[metric] - a[metric]), [metric, products]);
    const max = ranked[0]?.[metric] ?? 1;

    return (<ChartCard title="Top products" subtitle={metric === 'revenue' ? 'Ranked by revenue generated' : 'Ranked by units sold'} action={<div role="group" aria-label="Rank by" className="flex shrink-0 rounded-lg border border-line bg-canvas p-0.5">{options.map((option) => <button key={option.value} type="button" onClick={() => setMetric(option.value)} aria-pressed={metric === option.value} className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${metric === option.value ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg'}`}>{option.label}</button>)}</div>}>
      <ol className="space-y-4">
        {ranked.map((product, index) => {
            const primary = metric === 'revenue' ? formatCurrency(product.revenue) : `${formatNumber(product.units)} units`;
            const secondary = metric === 'revenue' ? `${formatNumber(product.units)} units` : formatCurrency(product.revenue);
            return (<motion.li key={product.id ?? product.name} layout transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
              <div className="flex items-baseline gap-3">
                <span className={`w-4 shrink-0 text-sm font-semibold tabular-nums ${index === 0 ? 'text-primary' : 'text-muted'}`}>{index + 1}</span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-fg">{product.name}</p><p className="truncate text-xs text-muted">{product.category ?? 'Product'} · {secondary}</p></div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-fg">{primary}</span>
              </div>
              <div className="ml-7 mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true"><motion.div className={`h-full rounded-full ${index === 0 ? 'bg-primary' : 'bg-primary/55'}`} initial={false} animate={{ width: `${product[metric] / max * 100}%` }} transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}/></div>
            </motion.li>);
        })}
      </ol>
    </ChartCard>);
}
