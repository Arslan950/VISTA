import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftIcon, CheckIcon, Loader2Icon, MailXIcon, PencilIcon, SendIcon, SparklesIcon } from 'lucide-react';
import { toast } from 'react-toastify';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

import { UrgencyBadge } from '../components/UrgencyBadge';
import { Badge } from '../components/Badge';
import { EmptyState } from '../components/EmptyState';
import { formatMailDateTime, getInitials } from '../utils/format';
import { handleApiError } from '../lib/errorHandler';
import api from '../lib/axiosInstance';
import { mapMails } from '../utils/apiMappers';

const EASE = [0.23, 1, 0.32, 1];
const backLinkClass = 'inline-flex items-center gap-1.5 rounded-md text-sm text-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export function MailDetail() {
  const { id } = useParams();
  const location = useLocation();
  const mailFromList = location.state?.mail?.id === id ? location.state.mail : null;

  const [mail, setMail] = useState(mailFromList);
  const [isLoadingMail, setIsLoadingMail] = useState(!mailFromList);
  const [draftState, setDraftState] = useState('idle');
  const [draft, setDraft] = useState('');
  const [draftSubject, setDraftSubject] = useState('');
  const [approved, setApproved] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    setDraftState('idle');
    setDraft('');
    setDraftSubject('');
    setApproved(false);
    setIsSent(false);

    if (mailFromList) {
      setMail(mailFromList);
      setIsLoadingMail(false);
      return () => { isCurrent = false; };
    }

    setMail(null);
    setIsLoadingMail(true);

    void api.get('/mails/getMails')
      .then((response) => {
        if (isCurrent) setMail(mapMails(response.data.data).find((item) => item.id === id) ?? null);
      })
      .catch((error) => {
        if (isCurrent) handleApiError(error);
      })
      .finally(() => {
        if (isCurrent) setIsLoadingMail(false);
      });

    return () => { isCurrent = false; };
  }, [id, mailFromList]);

  const generate = async () => {
    if (!mail) return;
    setDraftState('loading');
    setApproved(false);
    setIsSent(false);

    try {
      const response = await api.post('/mails/getDraft', { id: mail.id });
      const nextDraft = response.data.data;
      setDraft(nextDraft.content ?? '');
      setDraftSubject(nextDraft.subject ?? `Re: ${mail.subject}`);
      setDraftState('ready');
    } catch (error) {
      handleApiError(error);
      setDraftState('idle');
    }
  };

  const sendReply = async () => {
    if (!mail?.fromEmail) {
      toast.error('This email does not have a valid reply address.');
      return;
    }
    setIsSending(true);

    try {
      const response = await api.post('/mails/send-mail', {
        id: mail.id,
        to: mail.fromEmail,
        subject: draftSubject || `Re: ${mail.subject}`,
        content: draft
      });
      setIsSent(true);
      toast.success(response.data.message ?? 'Reply sent successfully.');
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSending(false);
    }
  };

  if (isLoadingMail) {
    return <div className="flex min-h-64 items-center justify-center text-muted"><Loader2Icon className="h-5 w-5 animate-spin" /></div>;
  }

  if (!mail) {
    return (
      <div className="space-y-4">
        <Link to="/mails" className={backLinkClass}><ArrowLeftIcon className="h-4 w-4" /> Back to mails</Link>
        <div className="rounded-xl border border-line bg-surface shadow-card">
          <EmptyState icon={MailXIcon} title="Mail not found" description="This email may have been deleted or the link is incorrect." action={<Link to="/mails" className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg">Go to inbox</Link>} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link to="/mails" className={backLinkClass}><ArrowLeftIcon className="h-4 w-4" /> Back to mails</Link>

      <article className="rounded-xl border border-line bg-surface shadow-card">
        <header className="border-b border-line p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <h2 className="text-xl font-semibold leading-snug text-fg sm:text-2xl">{mail.subject}</h2>
            <div className="shrink-0"><UrgencyBadge score={mail.urgency} /></div>
          </div>
          <div className="mt-5 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary" aria-hidden="true">{getInitials(mail.fromName)}</span>
            <dl className="grid min-w-0 flex-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="text-muted">From</dt>
              <dd className="min-w-0 truncate text-fg"><span className="font-medium">{mail.fromName}</span>{mail.fromEmail && <><span> </span><span className="text-muted">&lt;{mail.fromEmail}&gt;</span></>}</dd>
              <dt className="text-muted">Date</dt>
              <dd className="text-fg">{formatMailDateTime(mail.date)}</dd>
            </dl>
          </div>
        </header>
        <div className="whitespace-pre-line p-5 text-[15px] leading-7 text-fg/90 sm:p-6">{mail.body || 'The email body is not available.'}</div>
      </article>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void generate()}
          disabled={draftState === 'loading' || mail.isReplied}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-70"
        >
          {draftState === 'loading' ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <SparklesIcon className="h-4 w-4" />}
          {mail.isReplied ? 'Already Replied' : draftState === 'loading' ? 'Generating draft...' : draftState === 'ready' ? 'Regenerate draft' : 'Generate Draft'}
        </button>
        {draftState === 'idle' && <p className="text-sm text-muted">AI writes a reply based on this email's context.</p>}
      </div>

      <AnimatePresence mode="wait">
        {draftState === 'loading' && (
          <motion.div key="loading" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }} className="rounded-xl border border-line bg-surface p-5 shadow-card sm:p-6" aria-live="polite">
            <div className="flex items-center gap-2 text-sm text-muted"><Loader2Icon className="h-4 w-4 animate-spin text-primary" /> Generating draft...</div>
            <div className="mt-4 space-y-2.5" aria-hidden="true">{[92, 100, 84, 60].map((width) => <div key={width} className="h-3 animate-pulse rounded bg-surface-2" style={{ width: `${width}%` }} />)}</div>
          </motion.div>
        )}

        {draftState === 'ready' && (
          <motion.section key="draft" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} className={`rounded-xl border bg-surface shadow-card transition-colors duration-200 ${approved ? 'border-primary/40' : 'border-line'}`} aria-labelledby="draft-title">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
              <h3 id="draft-title" className="flex items-center gap-2 text-base font-semibold text-fg"><SparklesIcon className="h-4 w-4 text-primary" /> AI Draft Response</h3>
              {approved && <Badge tone="success"><CheckIcon className="h-3 w-3" /> {isSent ? 'Sent' : 'Approved'}</Badge>}
            </div>

            <div className="p-5 sm:p-6">
              <label htmlFor="draft-subject" className="block text-sm font-medium text-fg">Subject</label>
              <input id="draft-subject" value={draftSubject} onChange={(event) => setDraftSubject(event.target.value)} readOnly={isSent} className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-4 py-2.5 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-70" />

              <label htmlFor="draft" className="mt-4 block text-sm font-medium text-fg">Reply</label>

              <div className={`mt-1.5 overflow-hidden rounded-lg border bg-canvas ${isSent ? 'border-line opacity-70 pointer-events-none' : 'border-line focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30'}`}>
                <ReactQuill
                  theme="snow"
                  value={draft}
                  onChange={setDraft}
                  readOnly={isSent}
                  className="text-sm text-fg [&_.ql-editor]:min-h-[250px] [&_.ql-toolbar]:border-x-0 [&_.ql-toolbar]:border-t-0 [&_.ql-toolbar]:border-b-line [&_.ql-container]:border-none"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                {approved && !isSent && <button type="button" onClick={() => setApproved(false)} className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><PencilIcon className="h-4 w-4" /> Edit</button>}
                {!approved && <button type="button" onClick={() => setApproved(true)} disabled={draft.replace(/<[^>]*>/g, '').trim().length === 0} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"><CheckIcon className="h-4 w-4" /> Approve</button>}
                {approved && !isSent && <button type="button" onClick={() => void sendReply()} disabled={isSending || draft.replace(/<[^>]*>/g, '').trim().length === 0} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50">{isSending ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />} Send reply</button>}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}