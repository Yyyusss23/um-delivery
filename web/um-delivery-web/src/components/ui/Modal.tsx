'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: React.ReactNode;
    className?: string;
}

export function Modal({ open, onClose, title, description, children, className }: ModalProps) {
    const dialogRef = React.useRef<HTMLDialogElement>(null);
    const titleId = React.useId();
    const descriptionId = React.useId();

    React.useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (open) {
            dialog.showModal();
        } else {
            dialog.close();
        }
    }, [open]);

    React.useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const handleClose = () => onClose();
        dialog.addEventListener('close', handleClose);
        return () => dialog.removeEventListener('close', handleClose);
    }, [onClose]);

    // Handle escape key
    React.useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && open) {
                onClose();
            }
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [open, onClose]);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            aria-modal="true"
            role="dialog"
            className={cn(
                "glass-card rounded-2xl p-0 backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm",
                "max-w-lg w-full shadow-2xl border-white/50",
                className
            )}
            onClick={(e) => {
                // Close on backdrop click
                if (e.target === dialogRef.current) {
                    onClose();
                }
            }}
        >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <div>
                    <h2 id={titleId} className="text-xl font-semibold text-slate-800">{title}</h2>
                    {description && (
                        <p id={descriptionId} className="text-sm text-slate-500 mt-0.5">{description}</p>
                    )}
                </div>
                <button
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                    <X className="h-5 w-5" aria-hidden="true" />
                </button>
            </div>
            <div className="p-6">
                {children}
            </div>
        </dialog>
    );
}

