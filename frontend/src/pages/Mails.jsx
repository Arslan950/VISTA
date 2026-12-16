import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { InboxIcon, Loader2Icon, RefreshCwIcon } from 'lucide-react';
import { MailRow, MAIL_GRID } from '../components/MailRow';
import { SortHeader } from '../components/SortHeader';
import { EmptyState } from '../components/EmptyState';
import { handleApiError } from '../lib/errorHandler';
import api from '../lib/axiosInstance';
import { mapMails } from '../utils/apiMappers';

const defaultDir = { from: 'asc', subject: 'asc', date: 'desc', urgency: 'desc' };

export function Mails() {
    const [mails, setMails] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [sortKey, setSortKey] = useState('urgency');
    const [sortDir, setSortDir] = useState('desc');

    const loadMails = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await api.get('/mails/getMails');
            setMails(mapMails(response.data.data));
        } catch (error) {
            handleApiError(error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadMails();
    }, [loadMails]);

    const sorted = useMemo(() => [...mails].sort((a, b) => {
        let comparison = 0;
        if (sortKey === 'urgency') comparison = a.urgencyScore - b.urgencyScore;
        else if (sortKey === 'date') comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
        else if (sortKey === 'from') comparison = a.fromName.localeCompare(b.fromName);
        else comparison = a.subject.localeCompare(b.subject);
        return sortDir === 'asc' ? comparison : -comparison;
    }), [mails, sortKey, sortDir]);

    const handleSort = (key) => {
        if (key === sortKey) setSortDir((direction) => direction === 'asc' ? 'desc' : 'asc');
        else {
            setSortKey(key);
            setSortDir(defaultDir[key]);
        }
    };

    const urgentCount = mails.filter((mail) => mail.urgency >= 8).length;

    return (<div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted">{mails.length} messages · <span className="font-medium text-danger">{urgentCount} need attention</span></p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void loadMails()} disabled={isLoading} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-muted transition-colors hover:text-fg disabled:opacity-60" aria-label="Refresh mailbox">
            <RefreshCwIcon className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}/> Refresh
          </button>
          <div className="flex items-center gap-2 md:hidden">
            <label htmlFor="mail-sort" className="text-xs text-muted">Sort by</label>
            <select id="mail-sort" value={`${sortKey}:${sortDir}`} onChange={(event) => {
                const [key, direction] = event.target.value.split(':');
                setSortKey(key);
                setSortDir(direction);
            }} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30">
              <option value="urgency:desc">Most urgent</option>
              <option value="urgency:asc">Least urgent</option>
              <option value="date:desc">Newest</option>
              <option value="date:asc">Oldest</option>
              <option value="from:asc">Sender A–Z</option>
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div className={`hidden gap-4 border-b border-line px-5 py-2.5 md:grid ${MAIL_GRID}`}>
          <SortHeader label="From" active={sortKey === 'from'} direction={sortDir} onClick={() => handleSort('from')}/>
          <SortHeader label="Date" active={sortKey === 'date'} direction={sortDir} onClick={() => handleSort('date')}/>
          <SortHeader label="Subject" active={sortKey === 'subject'} direction={sortDir} onClick={() => handleSort('subject')}/>
          <div className="flex justify-end"><SortHeader label="Urgency" active={sortKey === 'urgency'} direction={sortDir} onClick={() => handleSort('urgency')} align="right"/></div>
        </div>

        {isLoading ? <div className="flex min-h-56 items-center justify-center text-muted"><Loader2Icon className="h-5 w-5 animate-spin"/></div> : sorted.length === 0 ?
            <EmptyState icon={InboxIcon} title="Inbox zero" description="No emails to review right now. New messages will appear here."/> :
            <ul className="divide-y divide-line/70">{sorted.map((mail) => <MailRow key={mail.id} mail={mail}/>)}</ul>}
      </div>
    </div>);
}
