import React from 'react';
export function ChartTooltip({ active, payload, label, valueFormatter = (v) => String(v), labelFormatter = (l) => l }) {
    if (!active || !payload || payload.length === 0)
        return null;
    return (<div className="min-w-[150px] rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs shadow-pop">
      {label !== undefined && label !== '' &&
            <p className="mb-1.5 font-medium text-fg">{labelFormatter(String(label))}</p>}
      <div className="space-y-1">
        {payload.map((entry) => {
            const fill = entry.payload?.fill;
            return (<div key={String(entry.dataKey ?? entry.name)} className="flex items-center gap-2 text-muted">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: entry.color ?? fill }} aria-hidden="true"/>
              
              <span>{entry.name}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums text-fg">
                {valueFormatter(Number(entry.value), String(entry.name))}
              </span>
            </div>);
        })}
      </div>
    </div>);
}
