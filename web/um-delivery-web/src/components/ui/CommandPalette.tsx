'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    Search,
    Package,
    Users,
    MapPin,
    LayoutDashboard,
    Navigation,
    Plus,
    Settings,
    LogOut,
    Command as CommandIcon,
    ArrowRight,
    Keyboard
} from 'lucide-react';

// ==========================================
// Command Types
// ==========================================

interface CommandItem {
    id: string;
    label: string;
    description?: string;
    icon?: React.ReactNode;
    shortcut?: string;
    action: () => void;
    keywords?: string[];
    section?: string;
}

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
    commands?: CommandItem[];
}

// ==========================================
// Default Commands
// ==========================================

const createDefaultCommands = (router: ReturnType<typeof useRouter>): CommandItem[] => [
    {
        id: 'dashboard',
        label: 'Go to Dashboard',
        description: 'View system overview',
        icon: <LayoutDashboard className="h-4 w-4" />,
        shortcut: 'G D',
        action: () => router.push('/dashboard'),
        keywords: ['home', 'overview', 'stats'],
        section: 'Navigation',
    },
    {
        id: 'orders',
        label: 'Go to Orders',
        description: 'View all orders',
        icon: <Package className="h-4 w-4" />,
        shortcut: 'G O',
        action: () => router.push('/orders'),
        keywords: ['list', 'deliveries'],
        section: 'Navigation',
    },
    {
        id: 'dispatch',
        label: 'Go to Dispatch',
        description: 'Assign orders to riders',
        icon: <Navigation className="h-4 w-4" />,
        shortcut: 'G P',
        action: () => router.push('/dispatch'),
        keywords: ['assign', 'queue'],
        section: 'Navigation',
    },
    {
        id: 'riders',
        label: 'Go to Riders',
        description: 'Manage rider fleet',
        icon: <Users className="h-4 w-4" />,
        shortcut: 'G R',
        action: () => router.push('/riders'),
        keywords: ['fleet', 'drivers'],
        section: 'Navigation',
    },
    {
        id: 'map',
        label: 'Go to Map',
        description: 'View campus map',
        icon: <MapPin className="h-4 w-4" />,
        shortcut: 'G M',
        action: () => router.push('/map'),
        keywords: ['locations', 'campus'],
        section: 'Navigation',
    },
    {
        id: 'components',
        label: 'Go to Components',
        description: 'View component showcase',
        icon: <LayoutDashboard className="h-4 w-4" />,
        shortcut: 'G C',
        action: () => router.push('/components'),
        keywords: ['ui', 'showcase', 'design'],
        section: 'Navigation',
    },
    // Quick Filters
    {
        id: 'filter-pending',
        label: 'Filter: Pending Orders',
        description: 'Show only pending orders',
        icon: <Package className="h-4 w-4" />,
        action: () => router.push('/orders?status=pending'),
        keywords: ['pending', 'filter', 'queue'],
        section: 'Quick Filters',
    },
    {
        id: 'filter-urgent',
        label: 'Filter: Urgent Orders',
        description: 'Show only urgent priority orders',
        icon: <Package className="h-4 w-4" />,
        action: () => router.push('/orders?priority=1'),
        keywords: ['urgent', 'filter', 'priority'],
        section: 'Quick Filters',
    },
    {
        id: 'filter-delivering',
        label: 'Filter: In Delivery',
        description: 'Show orders being delivered',
        icon: <Navigation className="h-4 w-4" />,
        action: () => router.push('/orders?status=delivering'),
        keywords: ['delivering', 'active', 'in transit'],
        section: 'Quick Filters',
    },
    {
        id: 'filter-available-riders',
        label: 'Filter: Available Riders',
        description: 'Show riders ready to accept orders',
        icon: <Users className="h-4 w-4" />,
        action: () => router.push('/riders?status=available'),
        keywords: ['available', 'free', 'riders'],
        section: 'Quick Filters',
    },
    // Actions
    {
        id: 'new-order',
        label: 'Create New Order',
        description: 'Start a new delivery',
        icon: <Plus className="h-4 w-4" />,
        shortcut: 'N',
        action: () => router.push('/student/orders/new'),
        keywords: ['add', 'create'],
        section: 'Actions',
    },
    {
        id: 'shortcuts',
        label: 'Keyboard Shortcuts',
        description: 'View all shortcuts',
        icon: <Keyboard className="h-4 w-4" />,
        shortcut: '?',
        action: () => {
            window.dispatchEvent(new CustomEvent('show-shortcuts'));
        },
        keywords: ['help', 'keys'],
        section: 'Help',
    },
];

// ==========================================
// Command Palette Component
// ==========================================

export function CommandPalette({ isOpen, onClose, commands: customCommands }: CommandPaletteProps) {
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);

    const defaultCommands = useMemo(() => createDefaultCommands(router), [router]);
    const allCommands = customCommands || defaultCommands;

    // Filter commands based on query
    const filteredCommands = useMemo(() => {
        if (!query.trim()) return allCommands;

        const searchTerms = query.toLowerCase().split(' ');
        return allCommands.filter(cmd => {
            const searchText = [
                cmd.label,
                cmd.description,
                ...(cmd.keywords || []),
            ].join(' ').toLowerCase();

            return searchTerms.every(term => searchText.includes(term));
        });
    }, [allCommands, query]);

    // Group by section
    const groupedCommands = useMemo(() => {
        const groups: Record<string, CommandItem[]> = {};
        filteredCommands.forEach(cmd => {
            const section = cmd.section || 'Commands';
            if (!groups[section]) groups[section] = [];
            groups[section].push(cmd);
        });
        return groups;
    }, [filteredCommands]);

    // Reset on open
    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 10);
        }
    }, [isOpen]);

    // Keyboard navigation
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedIndex(i => Math.min(i + 1, filteredCommands.length - 1));
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedIndex(i => Math.max(i - 1, 0));
                break;
            case 'Enter':
                e.preventDefault();
                if (filteredCommands[selectedIndex]) {
                    filteredCommands[selectedIndex].action();
                    onClose();
                }
                break;
            case 'Escape':
                e.preventDefault();
                onClose();
                break;
        }
    }, [filteredCommands, selectedIndex, onClose]);

    // Scroll selected into view
    useEffect(() => {
        const selected = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
        selected?.scrollIntoView({ block: 'nearest' });
    }, [selectedIndex]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Palette */}
            <div className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
                {/* Search Input */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
                    <Search className="h-5 w-5 text-slate-400" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => {
                            setQuery(e.target.value);
                            setSelectedIndex(0);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder="Type a command or search..."
                        className="flex-1 text-base outline-none placeholder:text-slate-400"
                    />
                    <kbd className="hidden sm:flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-400 bg-slate-100 rounded">
                        ESC
                    </kbd>
                </div>

                {/* Command List */}
                <div
                    ref={listRef}
                    className="max-h-[50vh] overflow-y-auto p-2"
                >
                    {filteredCommands.length === 0 ? (
                        <div className="py-8 text-center text-slate-500">
                            No commands found for "{query}"
                        </div>
                    ) : (
                        Object.entries(groupedCommands).map(([section, commands]) => (
                            <div key={section} className="mb-2">
                                <div className="px-3 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                    {section}
                                </div>
                                {commands.map((cmd) => {
                                    const globalIndex = filteredCommands.indexOf(cmd);
                                    const isSelected = globalIndex === selectedIndex;

                                    return (
                                        <button
                                            key={cmd.id}
                                            data-index={globalIndex}
                                            onClick={() => {
                                                cmd.action();
                                                onClose();
                                            }}
                                            onMouseEnter={() => setSelectedIndex(globalIndex)}
                                            className={cn(
                                                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors',
                                                isSelected
                                                    ? 'bg-primary text-white'
                                                    : 'hover:bg-slate-100'
                                            )}
                                        >
                                            <span className={cn(
                                                'flex-shrink-0',
                                                isSelected ? 'text-white' : 'text-slate-500'
                                            )}>
                                                {cmd.icon || <ArrowRight className="h-4 w-4" />}
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <div className={cn(
                                                    'font-medium truncate',
                                                    isSelected ? 'text-white' : 'text-slate-900'
                                                )}>
                                                    {cmd.label}
                                                </div>
                                                {cmd.description && (
                                                    <div className={cn(
                                                        'text-sm truncate',
                                                        isSelected ? 'text-white/80' : 'text-slate-500'
                                                    )}>
                                                        {cmd.description}
                                                    </div>
                                                )}
                                            </div>
                                            {cmd.shortcut && (
                                                <kbd className={cn(
                                                    'hidden sm:block px-2 py-0.5 text-xs font-mono rounded',
                                                    isSelected
                                                        ? 'bg-white/20 text-white'
                                                        : 'bg-slate-100 text-slate-500'
                                                )}>
                                                    {cmd.shortcut}
                                                </kbd>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-4 py-2 border-t border-slate-100 bg-slate-50 text-xs text-slate-500">
                    <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-slate-200 rounded font-mono">↑↓</kbd>
                            navigate
                        </span>
                        <span className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-slate-200 rounded font-mono">↵</kbd>
                            select
                        </span>
                    </div>
                    <span className="flex items-center gap-1">
                        <CommandIcon className="h-3 w-3" />
                        <kbd className="px-1.5 py-0.5 bg-slate-200 rounded font-mono">K</kbd>
                        to open
                    </span>
                </div>
            </div>
        </div>
    );
}

// ==========================================
// useCommandPalette Hook
// ==========================================

export function useCommandPalette() {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Cmd/Ctrl + K to open
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsOpen(prev => !prev);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return {
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
        toggle: () => setIsOpen(prev => !prev),
    };
}

// ==========================================
// Keyboard Shortcuts Overlay
// ==========================================

interface ShortcutGroup {
    title: string;
    shortcuts: { keys: string; description: string }[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
    {
        title: 'Global',
        shortcuts: [
            { keys: '⌘ K', description: 'Open command palette' },
            { keys: '?', description: 'Show this help' },
            { keys: 'Esc', description: 'Close modal/overlay' },
        ],
    },
    {
        title: 'Navigation',
        shortcuts: [
            { keys: 'G D', description: 'Go to Dashboard' },
            { keys: 'G O', description: 'Go to Orders' },
            { keys: 'G P', description: 'Go to Dispatch' },
            { keys: 'G R', description: 'Go to Riders' },
            { keys: 'G M', description: 'Go to Map' },
        ],
    },
    {
        title: 'Dispatch Center',
        shortcuts: [
            { keys: '↑ ↓', description: 'Navigate orders' },
            { keys: '← →', description: 'Navigate riders' },
            { keys: 'Enter', description: 'Assign selected' },
            { keys: 'P', description: 'Toggle priority filter' },
            { keys: 'U', description: 'Undo last assignment' },
            { keys: 'R', description: 'Refresh data' },
        ],
    },
    {
        title: 'Actions',
        shortcuts: [
            { keys: 'N', description: 'New order' },
            { keys: 'S', description: 'Search' },
        ],
    },
];

interface KeyboardShortcutsOverlayProps {
    isOpen: boolean;
    onClose: () => void;
}

export function KeyboardShortcutsOverlay({ isOpen, onClose }: KeyboardShortcutsOverlayProps) {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    // Listen for custom event
    useEffect(() => {
        const handleShowShortcuts = () => {
            // This will be handled by the parent component
        };
        window.addEventListener('show-shortcuts', handleShowShortcuts);
        return () => window.removeEventListener('show-shortcuts', handleShowShortcuts);
    }, []);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden mx-4">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <Keyboard className="h-5 w-5 text-primary" />
                        <h2 className="text-lg font-semibold text-slate-900">Keyboard Shortcuts</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <span className="sr-only">Close</span>
                        ×
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 max-h-[70vh] overflow-y-auto">
                    <div className="grid md:grid-cols-2 gap-6">
                        {SHORTCUT_GROUPS.map((group) => (
                            <div key={group.title}>
                                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
                                    {group.title}
                                </h3>
                                <div className="space-y-2">
                                    {group.shortcuts.map((shortcut, i) => (
                                        <div
                                            key={i}
                                            className="flex items-center justify-between py-1.5"
                                        >
                                            <span className="text-sm text-slate-600">
                                                {shortcut.description}
                                            </span>
                                            <kbd className="px-2 py-1 text-xs font-mono bg-slate-100 text-slate-600 rounded border border-slate-200">
                                                {shortcut.keys}
                                            </kbd>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 text-center text-sm text-slate-500">
                    Press <kbd className="px-1.5 py-0.5 bg-slate-200 rounded font-mono text-xs">?</kbd> anytime to show this help
                </div>
            </div>
        </div>
    );
}

// ==========================================
// useKeyboardShortcutsOverlay Hook
// ==========================================

export function useKeyboardShortcutsOverlay() {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // ? key to open (shift + /)
            if (e.key === '?' && !e.metaKey && !e.ctrlKey) {
                // Don't open if in an input
                if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                    return;
                }
                e.preventDefault();
                setIsOpen(true);
            }
        };

        const handleShowShortcuts = () => {
            setIsOpen(true);
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('show-shortcuts', handleShowShortcuts);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('show-shortcuts', handleShowShortcuts);
        };
    }, []);

    return {
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
    };
}
