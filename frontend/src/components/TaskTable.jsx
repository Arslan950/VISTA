import React from 'react';
import { AlertCircleIcon, BotIcon, PencilIcon, TargetIcon, Trash2Icon, UserIcon } from 'lucide-react';
import { Badge } from './Badge';
import { priorityTone, statusTone } from '../utils/taskStyles';
import { formatDueDate, isOverdue } from '../utils/format';
const sourceIcon = {
    Manual: UserIcon,
    Agent: BotIcon,
    Goal: TargetIcon
};
const iconBtn = 'rounded-lg p-2 text-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
function DueDate({ task }) {
    const overdue = isOverdue(task.dueDate, task.status);
    return (<span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm tabular-nums ${overdue ? 'font-medium text-danger' : 'text-muted'}`}>
      {overdue && <AlertCircleIcon className="h-3.5 w-3.5" aria-label="Overdue"/>}
      {formatDueDate(task.dueDate)}
    </span>);
}
export function TaskTable({ tasks, onEdit, onDelete }) {
    return (<>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th scope="col" className="px-5 py-3 font-medium">Title</th>
              <th scope="col" className="px-3 py-3 font-medium">Description</th>
              <th scope="col" className="px-3 py-3 font-medium">Source</th>
              <th scope="col" className="px-3 py-3 font-medium">Priority</th>
              <th scope="col" className="px-3 py-3 font-medium">Status</th>
              <th scope="col" className="px-3 py-3 font-medium">Due date</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {tasks.map((task) => {
            const SourceIcon = sourceIcon[task.source] ?? UserIcon;
            return (<tr key={task.id} className="transition-colors hover:bg-surface-2/60">
                  <td className={`max-w-[220px] px-5 py-3.5 font-medium ${task.status === 'Done' ? 'text-muted line-through decoration-muted/50' : 'text-fg'}`}>
                    <span className="line-clamp-2">{task.title}</span>
                  </td>
                  <td className="max-w-[280px] px-3 py-3.5 text-muted">
                    <span className="line-clamp-2">{task.description || '—'}</span>
                  </td>
                  <td className="px-3 py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-muted">
                      <SourceIcon className="h-3.5 w-3.5"/> {task.source}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <Badge tone={priorityTone[task.priority]}>{task.priority}</Badge>
                  </td>
                  <td className="px-3 py-3.5">
                    <Badge tone={statusTone[task.status]} dot>
                      {task.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-3.5">
                    <DueDate task={task}/>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`} className={`${iconBtn} hover:bg-surface-2 hover:text-fg`}>
                        <PencilIcon className="h-4 w-4"/>
                      </button>
                      <button type="button" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`} className={`${iconBtn} hover:bg-danger/10 hover:text-danger`}>
                        <Trash2Icon className="h-4 w-4"/>
                      </button>
                    </div>
                  </td>
                </tr>);
        })}
          </tbody>
        </table>
      </div>

      {/* Mobile / tablet list */}
      <ul className="divide-y divide-line/70 lg:hidden">
        {tasks.map((task) => {
            const SourceIcon = sourceIcon[task.source] ?? UserIcon;
            return (<li key={task.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={`font-medium ${task.status === 'Done' ? 'text-muted line-through decoration-muted/50' : 'text-fg'}`}>{task.title}</p>
                  {task.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{task.description}</p>}
                </div>
                <div className="-mr-2 -mt-1 flex shrink-0">
                  <button type="button" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`} className={`${iconBtn} hover:bg-surface-2 hover:text-fg`}>
                    <PencilIcon className="h-4 w-4"/>
                  </button>
                  <button type="button" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`} className={`${iconBtn} hover:bg-danger/10 hover:text-danger`}>
                    <Trash2Icon className="h-4 w-4"/>
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone={statusTone[task.status]} dot>
                  {task.status}
                </Badge>
                <Badge tone={priorityTone[task.priority]}>{task.priority}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <SourceIcon className="h-3.5 w-3.5"/> {task.source}
                </span>
                <span className="ml-auto">
                  <DueDate task={task}/>
                </span>
              </div>
            </li>);
        })}
      </ul>
    </>);
}
