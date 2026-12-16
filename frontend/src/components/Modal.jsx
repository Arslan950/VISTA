import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { XIcon } from 'lucide-react';
const EASE = [0.23, 1, 0.32, 1];
export function Modal({ open, onClose, title, description, children, size = 'md' }) {
    useEffect(() => {
        if (!open)
            return;
        const onKey = (e) => {
            if (e.key === 'Escape')
                onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);
    return (<AnimatePresence>
      {open &&
            <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div className="absolute inset-0 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }} onClick={onClose}/>
        
          <motion.div role="dialog" aria-modal="true" aria-labelledby="modal-title" className={`relative w-full ${size === 'sm' ? 'sm:max-w-md' : 'sm:max-w-xl'} max-h-[92vh] overflow-y-auto rounded-t-2xl border border-line bg-surface shadow-pop sm:rounded-2xl`} initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 8 }} transition={{ duration: 0.22, ease: EASE }}>
          
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
              <div>
                <h2 id="modal-title" className="text-base font-semibold text-fg">
                  {title}
                </h2>
                {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              
                <XIcon className="h-4 w-4"/>
              </button>
            </div>
            <div className="px-5 py-5 sm:px-6">{children}</div>
          </motion.div>
        </div>}
    </AnimatePresence>);
}
