import React, { useState } from 'react';
import { AlertTriangleIcon, FilesIcon, XIcon } from 'lucide-react';
import { toast } from 'react-toastify';
import { UploadZone } from '../components/UploadZone';
import { UploadFileItem } from '../components/UploadFileItem';
import { EmptyState } from '../components/EmptyState';
import { handleApiError } from '../lib/errorHandler';
import api from '../lib/axiosInstance';

const MAX_SIZE_MB = 10;
const MAX_BYTES = MAX_SIZE_MB * 1024 * 1024;

function isPdf(file) {
    return file.type === 'application/pdf' || file.type === '' && file.name.toLowerCase().endsWith('.pdf');
}

export function Upload() {
    const [entries, setEntries] = useState([]);
    const [errors, setErrors] = useState([]);

    const updateEntry = (id, update) => {
        setEntries((previous) => previous.map((entry) => entry.id === id ? { ...entry, ...update } : entry));
    };

    const uploadFile = async (entry) => {
        const formData = new FormData();
        formData.append('pdf', entry.file);

        try {
            const response = await api.post('/mails/upload-pdf', formData, {
                onUploadProgress: (event) => {
                    if (!event.total) return;
                    updateEntry(entry.id, { progress: Math.round(event.loaded / event.total * 100) });
                }
            });
            updateEntry(entry.id, { progress: 100, status: 'uploaded', upload: response.data.data });
            toast.success(`${entry.name} uploaded successfully.`);
        } catch (error) {
            const message = handleApiError(error);
            updateEntry(entry.id, { status: 'failed', error: message });
        }
    };

    const handleFiles = (files) => {
        const rejected = [];
        const accepted = [];

        files.forEach((file, index) => {
            if (!isPdf(file)) rejected.push(`“${file.name}” isn’t a PDF. Only PDF files are accepted.`);
            else if (file.size > MAX_BYTES) rejected.push(`“${file.name}” is larger than ${MAX_SIZE_MB} MB.`);
            else accepted.push({ id: `${Date.now()}-${index}-${file.name}`, name: file.name, size: file.size, file, progress: 0, status: 'uploading' });
        });

        setErrors(rejected);
        if (accepted.length) {
            setEntries((previous) => [...accepted, ...previous]);
            accepted.forEach((entry) => { void uploadFile(entry); });
        }
    };

    const removeEntry = (id) => setEntries((previous) => previous.filter((entry) => entry.id !== id));
    const uploadedCount = entries.filter((entry) => entry.status === 'uploaded').length;

    return (<div className="mx-auto max-w-4xl space-y-5">
      <p className="text-sm text-muted">Upload invoices, contracts or reports. Vista extracts key details and suggests tasks.</p>
      <UploadZone onFiles={handleFiles} maxSizeMb={MAX_SIZE_MB}/>

      {errors.length > 0 && <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3">
        <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-danger"/>
        <ul className="flex-1 space-y-0.5 text-sm text-danger">{errors.map((error) => <li key={error}>{error}</li>)}</ul>
        <button type="button" onClick={() => setErrors([])} aria-label="Dismiss errors" className="rounded-md p-1 text-danger/80 transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"><XIcon className="h-4 w-4"/></button>
      </div>}

      <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-card" aria-labelledby="files-title">
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5 sm:px-5">
          <h2 id="files-title" className="text-base font-semibold text-fg">Files</h2>
          {entries.length > 0 && <span className="text-xs text-muted">{uploadedCount} of {entries.length} uploaded</span>}
        </div>
        {entries.length === 0 ? <EmptyState icon={FilesIcon} title="No files yet" description="Files you add will appear here with their upload progress."/> : <ul className="divide-y divide-line/70">{entries.map((entry) => <UploadFileItem key={entry.id} entry={entry} onRemove={removeEntry}/>)}</ul>}
      </section>
    </div>);
}
