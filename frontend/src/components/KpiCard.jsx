import React from "react";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";
export function KpiCard({ label, value, change, icon: Icon }) {
    const positive = change >= 0;
    const TrendIcon = positive ? TrendingUpIcon : TrendingDownIcon;
    return <div className="flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-muted">
          <Icon className="h-4 w-4"/>
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-fg tabular-nums">{value}</p>
      <div className="mt-auto flex items-center gap-1.5 pt-3 text-xs">
        <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium ${positive ? 'bg-primary/10 text-primary' : 'bg-danger/10 text-danger'}`}>
          <TrendIcon className="h-3.5 w-3.5"/>
          {positive ? '+' : ''}
          {change.toFixed(1)}%
        </span>
        <span className="text-muted">vs previous 30 days</span>
      </div>
    </div>;
}
