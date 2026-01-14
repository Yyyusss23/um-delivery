'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// ==========================================
// Device Detection
// ==========================================

export function useIsMobile(breakpoint = 768): boolean {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < breakpoint);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, [breakpoint]);

    return isMobile;
}

export function useIsTablet(minBreakpoint = 768, maxBreakpoint = 1024): boolean {
    const [isTablet, setIsTablet] = useState(false);

    useEffect(() => {
        const checkTablet = () => {
            const width = window.innerWidth;
            setIsTablet(width >= minBreakpoint && width < maxBreakpoint);
        };

        checkTablet();
        window.addEventListener('resize', checkTablet);
        return () => window.removeEventListener('resize', checkTablet);
    }, [minBreakpoint, maxBreakpoint]);

    return isTablet;
}

export function useIsTouchDevice(): boolean {
    const [isTouch, setIsTouch] = useState(false);

    useEffect(() => {
        setIsTouch(
            'ontouchstart' in window ||
            navigator.maxTouchPoints > 0
        );
    }, []);

    return isTouch;
}

// ==========================================
// Safe Area Insets (for notched devices)
// ==========================================

interface SafeAreaInsets {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

export function useSafeAreaInsets(): SafeAreaInsets {
    const [insets, setInsets] = useState<SafeAreaInsets>({
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    });

    useEffect(() => {
        const computeInsets = () => {
            const style = getComputedStyle(document.documentElement);
            setInsets({
                top: parseInt(style.getPropertyValue('--sat') || '0', 10) ||
                    parseInt(style.getPropertyValue('env(safe-area-inset-top)') || '0', 10),
                right: parseInt(style.getPropertyValue('--sar') || '0', 10) ||
                    parseInt(style.getPropertyValue('env(safe-area-inset-right)') || '0', 10),
                bottom: parseInt(style.getPropertyValue('--sab') || '0', 10) ||
                    parseInt(style.getPropertyValue('env(safe-area-inset-bottom)') || '0', 10),
                left: parseInt(style.getPropertyValue('--sal') || '0', 10) ||
                    parseInt(style.getPropertyValue('env(safe-area-inset-left)') || '0', 10),
            });
        };

        computeInsets();
        window.addEventListener('resize', computeInsets);
        return () => window.removeEventListener('resize', computeInsets);
    }, []);

    return insets;
}

// ==========================================
// Viewport Height (accounts for mobile browser chrome)
// ==========================================

export function useViewportHeight(): number {
    const [height, setHeight] = useState(0);

    useEffect(() => {
        const updateHeight = () => {
            // Use visualViewport for more accurate height on mobile
            if (window.visualViewport) {
                setHeight(window.visualViewport.height);
            } else {
                setHeight(window.innerHeight);
            }
        };

        updateHeight();

        window.visualViewport?.addEventListener('resize', updateHeight);
        window.addEventListener('resize', updateHeight);

        return () => {
            window.visualViewport?.removeEventListener('resize', updateHeight);
            window.removeEventListener('resize', updateHeight);
        };
    }, []);

    return height;
}

// ==========================================
// Long Press Hook (for tap-and-hold interactions)
// ==========================================

interface UseLongPressOptions {
    threshold?: number; // ms before triggering
    onStart?: () => void;
    onFinish?: () => void;
    onCancel?: () => void;
}

export function useLongPress(
    callback: () => void,
    options: UseLongPressOptions = {}
) {
    const {
        threshold = 500,
        onStart,
        onFinish,
        onCancel,
    } = options;

    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isLongPressRef = useRef(false);
    const [progress, setProgress] = useState(0);
    const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const start = useCallback(() => {
        isLongPressRef.current = false;
        onStart?.();

        // Progress animation
        const startTime = Date.now();
        progressIntervalRef.current = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const newProgress = Math.min((elapsed / threshold) * 100, 100);
            setProgress(newProgress);
        }, 16);

        timeoutRef.current = setTimeout(() => {
            isLongPressRef.current = true;
            setProgress(100);
            callback();
            onFinish?.();
            clear();
        }, threshold);
    }, [callback, threshold, onStart, onFinish]);

    const clear = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
        if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
            progressIntervalRef.current = null;
        }
        setProgress(0);
    }, []);

    const cancel = useCallback(() => {
        clear();
        if (!isLongPressRef.current) {
            onCancel?.();
        }
    }, [clear, onCancel]);

    return {
        onMouseDown: start,
        onMouseUp: cancel,
        onMouseLeave: cancel,
        onTouchStart: start,
        onTouchEnd: cancel,
        onTouchCancel: cancel,
        progress,
        isPressed: progress > 0,
    };
}

// ==========================================
// Pull to Refresh Hook
// ==========================================

interface UsePullToRefreshOptions {
    onRefresh: () => Promise<void>;
    threshold?: number;
    resistance?: number;
}

export function usePullToRefresh(options: UsePullToRefreshOptions) {
    const { onRefresh, threshold = 80, resistance = 2.5 } = options;
    const [pullDistance, setPullDistance] = useState(0);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const startY = useRef(0);
    const containerRef = useRef<HTMLDivElement>(null);

    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        if (containerRef.current?.scrollTop === 0) {
            startY.current = e.touches[0].clientY;
        }
    }, []);

    const handleTouchMove = useCallback((e: React.TouchEvent) => {
        if (startY.current === 0 || isRefreshing) return;

        const currentY = e.touches[0].clientY;
        const diff = currentY - startY.current;

        if (diff > 0) {
            e.preventDefault();
            setPullDistance(Math.min(diff / resistance, threshold * 1.5));
        }
    }, [isRefreshing, resistance, threshold]);

    const handleTouchEnd = useCallback(async () => {
        if (pullDistance >= threshold && !isRefreshing) {
            setIsRefreshing(true);
            await onRefresh();
            setIsRefreshing(false);
        }
        setPullDistance(0);
        startY.current = 0;
    }, [pullDistance, threshold, isRefreshing, onRefresh]);

    return {
        containerRef,
        handlers: {
            onTouchStart: handleTouchStart,
            onTouchMove: handleTouchMove,
            onTouchEnd: handleTouchEnd,
        },
        pullDistance,
        isRefreshing,
        shouldTrigger: pullDistance >= threshold,
    };
}

// ==========================================
// Swipe Gesture Hook
// ==========================================

type SwipeDirection = 'left' | 'right' | 'up' | 'down';

interface UseSwipeOptions {
    onSwipe: (direction: SwipeDirection) => void;
    threshold?: number;
}

export function useSwipe(options: UseSwipeOptions) {
    const { onSwipe, threshold = 50 } = options;
    const startX = useRef(0);
    const startY = useRef(0);

    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        startX.current = e.touches[0].clientX;
        startY.current = e.touches[0].clientY;
    }, []);

    const handleTouchEnd = useCallback((e: React.TouchEvent) => {
        const endX = e.changedTouches[0].clientX;
        const endY = e.changedTouches[0].clientY;

        const diffX = endX - startX.current;
        const diffY = endY - startY.current;

        if (Math.abs(diffX) > Math.abs(diffY)) {
            // Horizontal swipe
            if (Math.abs(diffX) > threshold) {
                onSwipe(diffX > 0 ? 'right' : 'left');
            }
        } else {
            // Vertical swipe
            if (Math.abs(diffY) > threshold) {
                onSwipe(diffY > 0 ? 'down' : 'up');
            }
        }
    }, [onSwipe, threshold]);

    return {
        onTouchStart: handleTouchStart,
        onTouchEnd: handleTouchEnd,
    };
}

// ==========================================
// Haptic Feedback (where supported)
// ==========================================

export function useHapticFeedback() {
    const vibrate = useCallback((pattern: number | number[] = 10) => {
        if ('vibrate' in navigator) {
            navigator.vibrate(pattern);
        }
    }, []);

    const lightImpact = useCallback(() => vibrate(10), [vibrate]);
    const mediumImpact = useCallback(() => vibrate(25), [vibrate]);
    const heavyImpact = useCallback(() => vibrate(50), [vibrate]);
    const success = useCallback(() => vibrate([10, 50, 10]), [vibrate]);
    const warning = useCallback(() => vibrate([25, 25, 25]), [vibrate]);
    const error = useCallback(() => vibrate([50, 50, 50]), [vibrate]);

    return {
        vibrate,
        lightImpact,
        mediumImpact,
        heavyImpact,
        success,
        warning,
        error,
    };
}

// ==========================================
// Bottom Sheet Ergonomics
// ==========================================

export function useBottomSheetHeight() {
    const viewportHeight = useViewportHeight();
    const safeArea = useSafeAreaInsets();

    return {
        full: viewportHeight - safeArea.top,
        half: (viewportHeight - safeArea.top) / 2,
        compact: Math.min(400, viewportHeight * 0.4),
        safeBottom: safeArea.bottom,
    };
}

// ==========================================
// Touch Target Size Check (48px minimum per WCAG)
// ==========================================

export function useTouchTargetWarnings(enabled = process.env.NODE_ENV === 'development') {
    useEffect(() => {
        if (!enabled) return;

        const checkTouchTargets = () => {
            const interactive = document.querySelectorAll('button, a, input, select, textarea, [role="button"]');
            const warnings: string[] = [];

            interactive.forEach((el) => {
                const rect = el.getBoundingClientRect();
                if (rect.width < 44 || rect.height < 44) {
                    const id = el.id || el.className || el.tagName;
                    warnings.push(`Touch target too small (${Math.round(rect.width)}x${Math.round(rect.height)}px): ${id}`);
                }
            });

            if (warnings.length > 0) {
                console.warn('Touch target warnings:', warnings);
            }
        };

        // Run after initial render
        const timeout = setTimeout(checkTouchTargets, 2000);
        return () => clearTimeout(timeout);
    }, [enabled]);
}
