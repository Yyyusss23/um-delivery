'use client';

import { useState, useEffect, useRef, ReactNode, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

// ==========================================
// Bottom Sheet Component (Mobile Modal)
// ==========================================

interface BottomSheetProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: ReactNode;
    height?: 'auto' | 'half' | 'full';
    showHandle?: boolean;
    closeOnBackdrop?: boolean;
}

export function BottomSheet({
    isOpen,
    onClose,
    title,
    children,
    height = 'auto',
    showHandle = true,
    closeOnBackdrop = true,
}: BottomSheetProps) {
    const [mounted, setMounted] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const sheetRef = useRef<HTMLDivElement>(null);
    const startYRef = useRef(0);
    const currentYRef = useRef(0);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (isOpen) {
            setIsClosing(false);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const handleClose = useCallback(() => {
        setIsClosing(true);
        setTimeout(() => {
            onClose();
            setIsClosing(false);
        }, 300);
    }, [onClose]);

    // Handle swipe down to close
    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        startYRef.current = e.touches[0].clientY;
    }, []);

    const handleTouchMove = useCallback((e: React.TouchEvent) => {
        currentYRef.current = e.touches[0].clientY;
        const deltaY = currentYRef.current - startYRef.current;

        if (deltaY > 0 && sheetRef.current) {
            sheetRef.current.style.transform = `translateY(${deltaY}px)`;
        }
    }, []);

    const handleTouchEnd = useCallback(() => {
        const deltaY = currentYRef.current - startYRef.current;

        if (deltaY > 100) {
            handleClose();
        } else if (sheetRef.current) {
            sheetRef.current.style.transform = '';
        }
    }, [handleClose]);

    // Handle escape key
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                handleClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, handleClose]);

    const heightClass = {
        auto: 'max-h-[85vh]',
        half: 'h-1/2',
        full: 'h-[95vh]',
    }[height];

    if (!mounted || !isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 md:hidden">
            {/* Backdrop */}
            <div
                className={cn(
                    'absolute inset-0 bg-black/50 transition-opacity duration-300',
                    isClosing ? 'opacity-0' : 'opacity-100'
                )}
                onClick={closeOnBackdrop ? handleClose : undefined}
            />

            {/* Sheet */}
            <div
                ref={sheetRef}
                className={cn(
                    'absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-xl',
                    'transition-transform duration-300 ease-out',
                    heightClass,
                    isClosing ? 'translate-y-full' : 'translate-y-0',
                    !isClosing && 'animate-slide-up'
                )}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {/* Handle */}
                {showHandle && (
                    <div className="flex justify-center pt-3 pb-2">
                        <div className="w-10 h-1 bg-slate-300 rounded-full" />
                    </div>
                )}

                {/* Header */}
                {title && (
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                        <button
                            onClick={handleClose}
                            className="p-2 -mr-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <X className="h-5 w-5 text-slate-500" />
                        </button>
                    </div>
                )}

                {/* Content */}
                <div className="overflow-y-auto p-4" style={{ maxHeight: 'calc(85vh - 80px)' }}>
                    {children}
                </div>
            </div>
        </div>,
        document.body
    );
}

// ==========================================
// useBottomSheet Hook
// ==========================================

export function useBottomSheet() {
    const [isOpen, setIsOpen] = useState(false);

    return {
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
        toggle: () => setIsOpen(prev => !prev),
    };
}

// ==========================================
// Responsive Modal Wrapper
// ==========================================

interface ResponsiveModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: ReactNode;
}

export function ResponsiveModal({ isOpen, onClose, title, children }: ResponsiveModalProps) {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    if (isMobile) {
        return (
            <BottomSheet isOpen={isOpen} onClose={onClose} title={title}>
                {children}
            </BottomSheet>
        );
    }

    // Desktop: use regular centered modal
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 hidden md:flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={onClose} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full mx-4 max-h-[85vh] overflow-hidden">
                {title && (
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                        <button
                            onClick={onClose}
                            className="p-2 -mr-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <X className="h-5 w-5 text-slate-500" />
                        </button>
                    </div>
                )}
                <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(85vh - 80px)' }}>
                    {children}
                </div>
            </div>
        </div>
    );
}
