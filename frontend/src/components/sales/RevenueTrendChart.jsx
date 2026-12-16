import React from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartCard } from '../ChartCard';
import { ChartTooltip } from '../ChartTooltip';
import { CHART, axisTick } from '../../utils/chartTheme';
import { formatCurrency, formatNumber, parseISODate } from '../../utils/format';

const shortDate = (iso) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(parseISODate(iso));
const longDate = (iso) => new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(parseISODate(iso));

export function RevenueTrendChart({ data = [] }) {
    return (<ChartCard title="Revenue trend" subtitle="Daily revenue and orders · last 30 days" action={<div className="flex items-center gap-4 text-xs text-muted"><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden="true"/> Revenue</span><span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-info" aria-hidden="true"/> Orders</span></div>}>
      <div className="h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 0, left: -4, bottom: 0 }}>
            <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false}/>
            <XAxis dataKey="date" tickFormatter={shortDate} tick={axisTick} axisLine={false} tickLine={false} minTickGap={28} dy={8}/>
            <YAxis yAxisId="revenue" tickFormatter={(value) => formatCurrency(value, { compact: true, decimals: 1 })} tick={axisTick} axisLine={false} tickLine={false} width={56}/>
            <YAxis yAxisId="orders" orientation="right" tick={axisTick} axisLine={false} tickLine={false} width={36}/>
            <Tooltip cursor={{ stroke: CHART.grid, strokeWidth: 1 }} content={<ChartTooltip labelFormatter={longDate} valueFormatter={(value, name) => name === 'Revenue' ? formatCurrency(value) : formatNumber(value)}/>}/>
            <Area yAxisId="revenue" type="monotone" dataKey="revenue" name="Revenue" stroke={CHART.primary} strokeWidth={2.5} fill={CHART.primary} fillOpacity={0.12} activeDot={{ r: 5, strokeWidth: 0 }}/>
            <Line yAxisId="orders" type="monotone" dataKey="orders" name="Orders" stroke={CHART.secondary} strokeWidth={1.75} dot={false} activeDot={{ r: 4, strokeWidth: 0 }}/>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>);
}
