import React from 'react';
import { CheckCircle2Icon, FileTextIcon, XIcon } from 'lucide-react';
import { formatFileSize } from '../utils/format';
export function UploadFileItem({ entry, onRemove }) {
    const done = entry.status === 'uploaded';
    const failed = entry.status === 'failed';
    return (<li className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
        <FileTextIcon className="h-5 w-5"/>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-sm font-medium text-fg">{entry.name}</p>
          <span className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${done ? 'text-primary' : failed ? 'text-danger' : 'text-muted'}`} aria-live="polite">
            
            {done ?
            <>
                <CheckCircle2Icon className="h-3.5 w-3.5"/> Uploaded
              </> :
            failed ? 'Upload failed' : <span className="tabular-nums">Uploading {Math.round(entry.progress)}%</span>}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(entry.progress)} aria-label={`${entry.name} upload progress`}>
            
            <div className={`h-full rounded-full transition-[width] duration-200 ease-out ${done ? 'bg-primary' : failed ? 'bg-danger' : 'bg-primary/70'}`} style={{ width: `${entry.progress}%` }}/>
            
          </div>
          <span className="w-16 shrink-0 text-right text-xs tabular-nums text-muted">{formatFileSize(entry.size)}</span>
        </div>
      </div>
      <button type="button" onClick={() => onRemove(entry.id)} aria-label={`Remove ${entry.name}`} className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        
        <XIcon className="h-4 w-4"/>
      </button>
    </li>);
}
