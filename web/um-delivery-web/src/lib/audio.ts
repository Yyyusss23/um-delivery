'use client';

import { useEffect, useRef, useCallback, useState } from 'react';

// ==========================================
// Audio Notification System
// ==========================================

// Simple audio ping using Web Audio API (no external files needed)
function createAudioContext() {
    if (typeof window === 'undefined') return null;
    return new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
}

function playPing(audioContext: AudioContext, frequency = 880, duration = 0.15) {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

    // Envelope
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

// Two-tone urgent ping
function playUrgentPing(audioContext: AudioContext) {
    playPing(audioContext, 880, 0.1);
    setTimeout(() => playPing(audioContext, 1100, 0.1), 120);
}

// Three-tone success chime
function playSuccessChime(audioContext: AudioContext) {
    playPing(audioContext, 523, 0.1); // C5
    setTimeout(() => playPing(audioContext, 659, 0.1), 100); // E5
    setTimeout(() => playPing(audioContext, 784, 0.15), 200); // G5
}

// Error tone
function playErrorTone(audioContext: AudioContext) {
    playPing(audioContext, 220, 0.2);
}

// ==========================================
// useAudioNotifications Hook
// ==========================================

interface UseAudioNotificationsOptions {
    enabled?: boolean;
}

export function useAudioNotifications(options: UseAudioNotificationsOptions = {}) {
    const { enabled = true } = options;
    const audioContextRef = useRef<AudioContext | null>(null);

    // Lazy init audio context (requires user interaction)
    const ensureAudioContext = useCallback(() => {
        if (!audioContextRef.current) {
            audioContextRef.current = createAudioContext();
        }
        // Resume if suspended (browsers require user gesture)
        if (audioContextRef.current?.state === 'suspended') {
            audioContextRef.current.resume();
        }
        return audioContextRef.current;
    }, []);

    const playUrgent = useCallback(() => {
        if (!enabled) return;
        const ctx = ensureAudioContext();
        if (ctx) playUrgentPing(ctx);
    }, [enabled, ensureAudioContext]);

    const playSuccess = useCallback(() => {
        if (!enabled) return;
        const ctx = ensureAudioContext();
        if (ctx) playSuccessChime(ctx);
    }, [enabled, ensureAudioContext]);

    const playError = useCallback(() => {
        if (!enabled) return;
        const ctx = ensureAudioContext();
        if (ctx) playErrorTone(ctx);
    }, [enabled, ensureAudioContext]);

    const playNotification = useCallback(() => {
        if (!enabled) return;
        const ctx = ensureAudioContext();
        if (ctx) playPing(ctx, 660, 0.1);
    }, [enabled, ensureAudioContext]);

    return {
        playUrgent,
        playSuccess,
        playError,
        playNotification,
        initializeAudio: ensureAudioContext,
    };
}

// ==========================================
// useUrgentOrderAlert Hook
// ==========================================

interface UseUrgentOrderAlertOptions {
    urgentCount: number;
    enabled?: boolean;
}

export function useUrgentOrderAlert({ urgentCount, enabled = true }: UseUrgentOrderAlertOptions) {
    const previousCountRef = useRef(urgentCount);
    const audio = useAudioNotifications({ enabled });

    useEffect(() => {
        // Alert when urgent count increases
        if (urgentCount > previousCountRef.current && enabled) {
            audio.playUrgent();
        }
        previousCountRef.current = urgentCount;
    }, [urgentCount, enabled, audio]);

    return audio;
}

// ==========================================
// Audio Toggle Setting
// ==========================================

const AUDIO_ENABLED_KEY = 'um_delivery_audio_enabled';

export function useAudioSetting() {
    const [audioEnabled, setAudioEnabledState] = useState(true);

    // Load from localStorage on mount
    useEffect(() => {
        const stored = localStorage.getItem(AUDIO_ENABLED_KEY);
        if (stored !== null) {
            setAudioEnabledState(stored === 'true');
        }
    }, []);

    const setAudioEnabled = useCallback((enabled: boolean) => {
        setAudioEnabledState(enabled);
        localStorage.setItem(AUDIO_ENABLED_KEY, String(enabled));
    }, []);

    const toggleAudio = useCallback(() => {
        setAudioEnabled(!audioEnabled);
    }, [audioEnabled, setAudioEnabled]);

    return {
        audioEnabled,
        setAudioEnabled,
        toggleAudio,
    };
}
