'use client';

import { useEffect, useRef, useCallback, useState } from 'react';

// ==========================================
// Skip to Content Link
// ==========================================

interface SkipToContentProps {
    targetId?: string;
    label?: string;
}

export function SkipToContent({ targetId = 'main-content', label = 'Skip to content' }: SkipToContentProps) {
    return (
        <a
            href={`#${targetId}`}
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary focus:text-white focus:rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
        >
            {label}
        </a>
    );
}

// ==========================================
// Focus Trap Hook
// ==========================================

export function useFocusTrap(isActive: boolean) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isActive || !containerRef.current) return;

        const container = containerRef.current;
        const focusableElements = container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );

        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        firstElement.focus();

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Tab') return;

            if (e.shiftKey) {
                if (document.activeElement === firstElement) {
                    e.preventDefault();
                    lastElement.focus();
                }
            } else {
                if (document.activeElement === lastElement) {
                    e.preventDefault();
                    firstElement.focus();
                }
            }
        };

        container.addEventListener('keydown', handleKeyDown);
        return () => container.removeEventListener('keydown', handleKeyDown);
    }, [isActive]);

    return containerRef;
}

// ==========================================
// Announce for Screen Readers
// ==========================================

let announcer: HTMLDivElement | null = null;

function getAnnouncer(): HTMLDivElement {
    if (!announcer && typeof document !== 'undefined') {
        announcer = document.createElement('div');
        announcer.setAttribute('aria-live', 'polite');
        announcer.setAttribute('aria-atomic', 'true');
        announcer.className = 'sr-only';
        document.body.appendChild(announcer);
    }
    return announcer!;
}

export function announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
    const el = getAnnouncer();
    el.setAttribute('aria-live', priority);
    el.textContent = '';
    requestAnimationFrame(() => {
        el.textContent = message;
    });
}

// ==========================================
// useAnnounce Hook
// ==========================================

export function useAnnounce() {
    return useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
        announce(message, priority);
    }, []);
}

// ==========================================
// Roving Tabindex Hook
// ==========================================

interface UseRovingTabindexOptions {
    orientation?: 'horizontal' | 'vertical' | 'both';
    loop?: boolean;
}

export function useRovingTabindex<T extends HTMLElement>(
    items: T[],
    options: UseRovingTabindexOptions = {}
) {
    const { orientation = 'vertical', loop = true } = options;
    const [activeIndex, setActiveIndex] = useState(0);

    const handleKeyDown = useCallback((e: React.KeyboardEvent, currentIndex: number) => {
        let nextIndex = currentIndex;
        const lastIndex = items.length - 1;

        const isHorizontal = orientation === 'horizontal' || orientation === 'both';
        const isVertical = orientation === 'vertical' || orientation === 'both';

        if ((e.key === 'ArrowDown' && isVertical) || (e.key === 'ArrowRight' && isHorizontal)) {
            e.preventDefault();
            nextIndex = currentIndex + 1;
            if (nextIndex > lastIndex) nextIndex = loop ? 0 : lastIndex;
        } else if ((e.key === 'ArrowUp' && isVertical) || (e.key === 'ArrowLeft' && isHorizontal)) {
            e.preventDefault();
            nextIndex = currentIndex - 1;
            if (nextIndex < 0) nextIndex = loop ? lastIndex : 0;
        } else if (e.key === 'Home') {
            e.preventDefault();
            nextIndex = 0;
        } else if (e.key === 'End') {
            e.preventDefault();
            nextIndex = lastIndex;
        }

        if (nextIndex !== currentIndex) {
            setActiveIndex(nextIndex);
            items[nextIndex]?.focus();
        }
    }, [items, orientation, loop]);

    const getTabIndex = useCallback((index: number) => {
        return index === activeIndex ? 0 : -1;
    }, [activeIndex]);

    return { activeIndex, setActiveIndex, handleKeyDown, getTabIndex };
}

// ==========================================
// Reduce Motion Hook
// ==========================================

export function usePrefersReducedMotion(): boolean {
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        setPrefersReducedMotion(mediaQuery.matches);

        const listener = (e: MediaQueryListEvent) => {
            setPrefersReducedMotion(e.matches);
        };

        mediaQuery.addEventListener('change', listener);
        return () => mediaQuery.removeEventListener('change', listener);
    }, []);

    return prefersReducedMotion;
}

// ==========================================
// Visually Hidden Component
// ==========================================

interface VisuallyHiddenProps {
    children: React.ReactNode;
}

export function VisuallyHidden({ children }: VisuallyHiddenProps) {
    return <span className="sr-only">{children}</span>;
}

// ==========================================
// Focus Visible Manager
// ==========================================

export function useFocusVisible() {
    const [isFocusVisible, setIsFocusVisible] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Tab') setIsFocusVisible(true);
        };

        const handleMouseDown = () => {
            setIsFocusVisible(false);
        };

        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleMouseDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleMouseDown);
        };
    }, []);

    return isFocusVisible;
}

// ==========================================
// Accessible Icon Button
// ==========================================

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    label: string;
    icon: React.ReactNode;
    size?: 'sm' | 'md' | 'lg';
}

export function IconButton({ label, icon, size = 'md', className, ...props }: IconButtonProps) {
    const sizes = {
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-12 w-12',
    };

    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            className={`${sizes[size]} inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ${className || ''}`}
            {...props}
        >
            {icon}
        </button>
    );
}

// ==========================================
// Live Region Component
// ==========================================

interface LiveRegionProps {
    message: string;
    priority?: 'polite' | 'assertive' | 'off';
    clearAfter?: number;
}

export function LiveRegion({ message, priority = 'polite', clearAfter }: LiveRegionProps) {
    const [displayMessage, setDisplayMessage] = useState(message);

    useEffect(() => {
        setDisplayMessage(message);

        if (clearAfter && message) {
            const timer = setTimeout(() => setDisplayMessage(''), clearAfter);
            return () => clearTimeout(timer);
        }
    }, [message, clearAfter]);

    return (
        <div aria-live={priority} aria-atomic="true" className="sr-only">
            {displayMessage}
        </div>
    );
}
