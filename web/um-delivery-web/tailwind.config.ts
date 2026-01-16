import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "var(--background)",
                foreground: "var(--foreground)",
                // Brand colors
                brand: {
                    dark: "#0f172a",
                    surface: "#ffffff",
                    accent: "#f1f5f9",
                    cyan: "#0ea5e9",
                    purple: "#6366f1",
                    pink: "#ec4899",
                },
                // Status colors (per Design Master Document)
                status: {
                    pending: "#D97706",      // Amber-600 (darker for contrast)
                    assigned: "#2563EB",     // Blue-600
                    "picked-up": "#4F46E5",  // Indigo-600
                    delivering: "#7C3AED",   // Violet-600
                    delivered: "#059669",    // Emerald-600
                    cancelled: "#DC2626",    // Red-600 (solid for visibility)
                    failed: "#B91C1C",       // Red-700
                },
                // Priority colors
                priority: {
                    urgent: "#EF4444",       // Red
                    normal: "#64748B",       // Slate
                    low: "#94A3B8",          // Light slate
                },
                // UI semantic colors
                primary: "#4F46E5",          // Indigo 600
                destructive: "#EF4444",      // Red 500
            },
            // Spacing follows 8px grid
            spacing: {
                "micro": "4px",
                "base": "8px",
                "sm": "12px",
                "md": "16px",
                "lg": "24px",
                "section": "32px",
            },
            // Border radius per spec
            borderRadius: {
                "button": "6px",
                "card": "8px",
                "modal": "12px",
                "badge": "9999px",
            },
            animation: {
                "float": "float 6s ease-in-out infinite",
                "pulse-slow": "pulse 3s infinite",
                "slide-in": "slideIn 0.2s ease-out",
                "slide-out": "slideOut 0.2s ease-in",
                "fade-in": "fadeIn 0.2s ease-out",
                "scale-pulse": "scalePulse 0.2s ease-out",
                "breathe": "breathe 2s ease-in-out infinite",
            },
            keyframes: {
                float: {
                    "0%, 100%": { transform: "translateY(0)" },
                    "50%": { transform: "translateY(-6px)" },
                },
                slideIn: {
                    "0%": { transform: "translateX(100%)", opacity: "0" },
                    "100%": { transform: "translateX(0)", opacity: "1" },
                },
                slideOut: {
                    "0%": { transform: "translateX(0)", opacity: "1" },
                    "100%": { transform: "translateX(100%)", opacity: "0" },
                },
                fadeIn: {
                    "0%": { opacity: "0" },
                    "100%": { opacity: "1" },
                },
                scalePulse: {
                    "0%": { transform: "scale(1)" },
                    "50%": { transform: "scale(1.05)" },
                    "100%": { transform: "scale(1)" },
                },
                breathe: {
                    "0%, 100%": { opacity: "0.9" },
                    "50%": { opacity: "1" },
                },
            },
        },
    },
    plugins: [],
};
export default config;
