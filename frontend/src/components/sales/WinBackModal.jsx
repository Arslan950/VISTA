import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckIcon, Loader2Icon, PencilIcon, SendIcon, SparklesIcon, XIcon } from 'lucide-react';
import ReactQuill from 'react-quill';
import { toast } from 'react-toastify';
import 'react-quill/dist/quill.snow.css';
import api from '../../lib/axiosInstance';
import { handleApiError } from '../../lib/errorHandler';

const EASE = [0.23, 1, 0.32, 1];
const hasText = (value) => value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').trim().length > 0;

export function WinBackModal({ customer, onClose }) {
  const [draftState, setDraftState] = useState('loading');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [approved, setApproved] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const hasFetchedRef = useRef(false);

  const fallbackSubject = useMemo(() => `We miss you, ${customer.name}`, [customer.name]);
  const draftIsValid = subject.trim().length > 0 && hasText(content);

  const generate = async () => {
    setDraftState('loading');
    setApproved(false);
    setIsSent(false);
    try {
      const response = await api.post('/campaign/win-back', {
        name: customer.name,
        email: customer.email,
        daysInactive: customer.daysInactive,
        totalSpent: customer.totalSpent,
        segment: customer.segment,
      });
      const draft = response.data.data?.draft ?? {};
      setSubject(draft.subject ?? fallbackSubject);
      setContent(draft.content ?? '');
      setDraftState('ready');
    } catch (error) {
      handleApiError(error);
      setDraftState('error');
    }
  };

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    void generate();
    // The modal is remounted for every selected customer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendWinBack = async () => {
    setIsSending(true);
    try {
      const response = await api.post('/campaign/win-back/send', {
        to: customer.email,
        subject,
        content,
      });
      setIsSent(true);
      toast.success(response.data.message ?? 'Win-back email sent successfully.');
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isSending) onClose();
        }}
      >
        <motion.section
          role="dialog"
          aria-modal="true"
          aria-labelledby="win-back-title"
          initial={{ opacity: 0, scale: 0.98, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 12 }}
          transition={{ duration: 0.2, ease: EASE }}
          className="max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-xl border border-line bg-surface shadow-xl"
        >
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
            <div>
              <h2 id="win-back-title" className="flex items-center gap-2 text-base font-semibold text-fg">
                <SparklesIcon className="h-4 w-4 text-primary" /> Win-back email
              </h2>
              <p className="mt-1 text-sm text-muted">
                To <span className="font-medium text-fg">{customer.name}</span> &middot; {customer.email}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSending}
              aria-label="Close win-back email"
              className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:opacity-60"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </header>

          <div className="p-5 sm:p-6">
            {draftState === 'loading' && (
              <div className="space-y-3 py-8" aria-live="polite">
                <div className="flex items-center gap-2 text-sm text-muted">
                  <Loader2Icon className="h-4 w-4 animate-spin text-primary" /> Generating a personalized win-back email...
                </div>
                {[100, 92, 78, 64].map((width) => (
                  <div key={width} className="h-3 animate-pulse rounded bg-surface-2" style={{ width: `${width}%` }} />
                ))}
              </div>
            )}

            {draftState === 'error' && (
              <div className="space-y-4 py-6 text-center">
                <p className="text-sm text-muted">The win-back draft could not be generated.</p>
                <button
                  type="button"
                  onClick={() => void generate()}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover"
                >
                  <SparklesIcon className="h-4 w-4" /> Try again
                </button>
              </div>
            )}

            {draftState === 'ready' && (
              <>
                <label htmlFor="win-back-subject" className="block text-sm font-medium text-fg">
                  Subject
                </label>
                <input
                  id="win-back-subject"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  readOnly={approved || isSent}
                  className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-4 py-2.5 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 read-only:opacity-70"
                />

                <label htmlFor="win-back-content" className="mt-4 block text-sm font-medium text-fg">
                  Email
                </label>
                <div
                  className={`mt-1.5 overflow-hidden rounded-lg border bg-canvas ${
                    approved || isSent
                      ? 'pointer-events-none border-line opacity-70'
                      : 'border-line focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30'
                  }`}
                >
                  <ReactQuill
                    theme="snow"
                    value={content}
                    onChange={setContent}
                    readOnly={approved || isSent}
                    className="text-sm text-fg [&_.ql-editor]:min-h-[250px] [&_.ql-toolbar]:border-x-0 [&_.ql-toolbar]:border-t-0 [&_.ql-toolbar]:border-b-line [&_.ql-container]:border-none"
                  />
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                  {approved && !isSent && (
                    <button
                      type="button"
                      onClick={() => setApproved(false)}
                      className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <PencilIcon className="h-4 w-4" /> Edit
                    </button>
                  )}
                  {!approved && !isSent && (
                    <button
                      type="button"
                      onClick={() => setApproved(true)}
                      disabled={!draftIsValid}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CheckIcon className="h-4 w-4" /> Approve
                    </button>
                  )}
                  {approved && !isSent && (
                    <button
                      type="button"
                      onClick={() => void sendWinBack()}
                      disabled={isSending || !draftIsValid}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSending ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />} Send win-back
                    </button>
                  )}
                  {isSent && (
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-success">
                      <CheckIcon className="h-4 w-4" /> Sent
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}