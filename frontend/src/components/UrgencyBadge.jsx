import React from 'react';
import { urgencyTone } from '../utils/taskStyles';
const barColor = { danger: 'bg-danger', warning: 'bg-warning', success: 'bg-primary' };
const textColor = { danger: 'text-danger', warning: 'text-warning', success: 'text-primary' };
const trackColor = { danger: 'bg-danger/15', warning: 'bg-warning/15', success: 'bg-primary/15' };
export function UrgencyBadge({ score }) {
    const tone = urgencyTone(score);
    return (<span className="inline-flex items-center gap-2" aria-label={`Urgency score ${score} out of 100`}>
      
      <span className={`h-1.5 w-14 overflow-hidden rounded-full ${trackColor[tone]}`} aria-hidden="true">
        <span className={`block h-full rounded-full ${barColor[tone]}`} style={{ width: `${score}%` }}/>
      </span>
      <span className={`w-7 text-right text-sm font-semibold tabular-nums ${textColor[tone]}`}>
        {score}
      </span>
    </span>);
}
