'use client';

import { useEffect } from 'react';

/**
 * Silences specific console errors that are expected/unavoidable in development.
 * Specifically targets Google Maps Billing errors to keep the console clean.
 */
export function ConsoleSilencer() {
    useEffect(() => {
        const originalError = console.error;

        console.error = (...args) => {
            // Check if the error is the specific Google Maps billing error
            if (args.some(arg =>
                typeof arg === 'string' && (
                    arg.includes('BillingNotEnabledMapError') ||
                    arg.includes('Google Maps JavaScript API error: BillingNotEnabledMapError')
                )
            )) {
                // Suppress this specific error
                return;
            }

            // Pass through all other errors
            originalError.apply(console, args);
        };

        // Cleanup not strictly necessary for console override, but good practice
        return () => {
            console.error = originalError;
        };
    }, []);

    return null;
}
