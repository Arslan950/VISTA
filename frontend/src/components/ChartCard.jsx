import React from 'react';
export function ChartCard({ title, subtitle, action, children, className = '' }) {
    return (<section className={`flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-fg">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </section>);
}
