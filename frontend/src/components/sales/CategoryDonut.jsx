import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartCard } from '../ChartCard';
import { ChartTooltip } from '../ChartTooltip';
import { CATEGORY_COLORS } from '../../utils/chartTheme';
import { formatCurrency } from '../../utils/format';

export function CategoryDonut({ data = [] }) {
    const total = data.reduce((sum, category) => sum + category.revenue, 0);

    return (<ChartCard title="Category breakdown" subtitle="Revenue by product category">
      <div className="relative mx-auto h-48 max-w-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="revenue" nameKey="category" innerRadius="64%" outerRadius="92%" paddingAngle={2} stroke="none">
              {data.map((category, index) => <Cell key={category.category} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}/>) }
            </Pie>
            <Tooltip content={<ChartTooltip valueFormatter={(value) => formatCurrency(value)}/>}/>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-xs text-muted">Total</span><span className="text-lg font-semibold tabular-nums text-fg">{formatCurrency(total, { compact: true, decimals: 1 })}</span></div>
      </div>
      <ul className="mt-5 space-y-2.5">
        {data.map((category, index) => <li key={category.category} className="flex items-center gap-2.5 text-sm">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }} aria-hidden="true"/>
          <span className="min-w-0 flex-1 truncate text-muted">{category.category}</span>
          <span className="tabular-nums text-fg">{formatCurrency(category.revenue, { compact: true, decimals: 1 })}</span>
          <span className="w-12 text-right text-xs tabular-nums text-muted">{total ? (category.revenue / total * 100).toFixed(1) : '0.0'}%</span>
        </li>)}
      </ul>
    </ChartCard>);
}
