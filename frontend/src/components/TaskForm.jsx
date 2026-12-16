import React, { useState } from 'react';
import { daysFromNow } from '../utils/format';
const sources = ['Manual', 'Agent'];
const priorities = ['High', 'Medium', 'Low'];
const statuses = ['To Do', 'In Progress', 'Done'];
const fieldClass = 'mt-1.5 w-full rounded-lg border bg-canvas px-3 py-2 text-sm text-fg placeholder:text-muted/70 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const labelClass = 'block text-sm font-medium text-fg';
export function TaskForm({ initial, onSubmit, onCancel, isSubmitting = false }) {
    const [values, setValues] = useState(() => ({
        title: initial?.title ?? '',
        description: initial?.description ?? '',
        source: initial?.source ?? 'Manual',
        priority: initial?.priority ?? 'Medium',
        status: initial?.status ?? 'To Do',
        dueDate: initial?.dueDate ?? daysFromNow(7)
    }));
    const [errors, setErrors] = useState({});
    const update = (key, value) => {
        setValues((v) => ({ ...v, [key]: value }));
        if (key === 'title' || key === 'dueDate')
            setErrors((e) => ({ ...e, [key]: undefined }));
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        const next = {};
        if (!values.title.trim())
            next.title = 'Title is required.';
        if (!values.dueDate)
            next.dueDate = 'Due date is required.';
        setErrors(next);
        if (Object.keys(next).length > 0)
            return;
        await onSubmit({ ...values, title: values.title.trim(), description: values.description.trim() });
    };
    return (<form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="task-title" className={labelClass}>
          Title
        </label>
        <input id="task-title" autoFocus value={values.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Follow up with supplier" aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'task-title-error' : undefined} className={`${fieldClass} ${errors.title ? 'border-danger' : 'border-line'}`}/>
        
        {errors.title &&
            <p id="task-title-error" className="mt-1 text-xs text-danger">
            {errors.title}
          </p>}
      </div>

      <div>
        <label htmlFor="task-description" className={labelClass}>
          Description
        </label>
        <textarea id="task-description" rows={3} value={values.description} onChange={(e) => update('description', e.target.value)} placeholder="Add context or next steps" className={`${fieldClass} resize-y border-line`}/>
        
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="task-source" className={labelClass}>
            Source
          </label>
          <select id="task-source" value={values.source} onChange={(e) => update('source', e.target.value)} className={`${fieldClass} border-line`}>
            
            {sources.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="task-priority" className={labelClass}>
            Priority
          </label>
          <select id="task-priority" value={values.priority} onChange={(e) => update('priority', e.target.value)} className={`${fieldClass} border-line`}>
            
            {priorities.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="task-status" className={labelClass}>
            Status
          </label>
          <select id="task-status" value={values.status} onChange={(e) => update('status', e.target.value)} className={`${fieldClass} border-line`}>
            
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="task-due" className={labelClass}>
          Due date
        </label>
        <input id="task-due" type="date" value={values.dueDate} onChange={(e) => update('dueDate', e.target.value)} aria-invalid={Boolean(errors.dueDate)} className={`${fieldClass} sm:max-w-[220px] ${errors.dueDate ? 'border-danger' : 'border-line'}`}/>
        
        {errors.dueDate && <p className="mt-1 text-xs text-danger">{errors.dueDate}</p>}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={isSubmitting} className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60">
          
          Cancel
        </button>
        <button type="submit" disabled={isSubmitting} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60">
          
          {isSubmitting ? 'Saving...' : initial ? 'Save changes' : 'Add task'}
        </button>
      </div>
    </form>);
}
