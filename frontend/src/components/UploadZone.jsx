import React, { useRef, useState } from 'react';
import { UploadCloudIcon } from 'lucide-react';
export function UploadZone({ onFiles, maxSizeMb }) {
    const inputRef = useRef(null);
    const [dragging, setDragging] = useState(false);
    const handleDrop = (e) => {
        e.preventDefault();
        setDragging(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length)
            onFiles(files);
    };
    const handleChange = (e) => {
        const files = Array.from(e.target.files ?? []);
        if (files.length)
            onFiles(files);
        e.target.value = '';
    };
    return (<div onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
        }} onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget))
                setDragging(false);
        }} onDrop={handleDrop} className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors duration-150 sm:py-20 ${dragging ? 'border-primary bg-primary/5' : 'border-line bg-surface'}`}>
      
      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl transition-colors duration-150 ${dragging ? 'bg-primary/15 text-primary' : 'bg-surface-2 text-muted'}`}>
        
        <UploadCloudIcon className="h-7 w-7"/>
      </div>
      <p className="mt-5 text-base font-semibold text-fg">
        {dragging ? 'Drop your PDFs to upload' : 'Drag and drop PDF files here'}
      </p>
      <p className="mt-1 text-sm text-muted">PDF only · up to {maxSizeMb} MB per file · multiple files allowed</p>
      <button type="button" onClick={() => inputRef.current?.click()} className="mt-6 rounded-lg border border-line bg-surface-2 px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        
        Browse files
      </button>
      <input ref={inputRef} type="file" accept="application/pdf" multiple onChange={handleChange} className="sr-only" tabIndex={-1} aria-hidden="true"/>
      
    </div>);
}
