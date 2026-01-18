'use client';

import { useState, useEffect, useRef } from 'react';
import { Location, LocationType } from '@/lib/types';
import { Search, MapPin, Coffee, Book, Home, Building } from 'lucide-react';

interface LocationSearchProps {
    locations: Location[];
    onSelect: (location: Location) => void;
    value?: string;
    placeholder?: string;
}

const typeIcons: Record<LocationType | string, any> = {
    food: Coffee,
    academic: Book,
    residential: Home,
    facility: Building,
};

export function LocationSearch({ locations, onSelect, value, placeholder }: LocationSearchProps) {
    const [query, setQuery] = useState(value || '');
    const [suggestions, setSuggestions] = useState<Location[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    // Sync with controlled value
    useEffect(() => {
        if (value !== undefined) {
            setQuery(value);
        }
    }, [value]);

    // AI/Fuzzy Search Logic
    useEffect(() => {
        if (!query.trim()) {
            setSuggestions([]);
            return;
        }

        const lowerQuery = query.toLowerCase();

        // Split query into terms for smarter matching
        const terms = lowerQuery.split(/\s+/).filter(t => t.length > 0);

        const matched = locations.filter(loc => {
            const lowerName = loc.name.toLowerCase();
            const lowerCode = loc.code.toLowerCase();
            const lowerType = loc.type.toLowerCase();

            // 1. Exact Type Match (e.g. user types "food" or "cafe")
            if ((lowerQuery === 'food' || lowerQuery === 'cafe') && loc.type === 'food') return true;
            if (lowerQuery === 'college' && loc.type === 'residential') return true;

            // 2. Score-based matching
            let score = 0;

            // Name exact match
            if (lowerName.includes(lowerQuery)) score += 10;
            // Code exact match
            if (lowerCode === lowerQuery) score += 20;

            // Term matching (fuzzy simulation)
            let termsMatched = 0;
            for (const term of terms) {
                if (lowerName.includes(term) || lowerCode.includes(term) || lowerType.includes(term)) {
                    termsMatched++;
                }
            }

            if (termsMatched === terms.length && terms.length > 0) score += 5;

            // Return true if score is high enough or rudimentary match
            return score > 0 || (termsMatched > 0); // relaxed for now
        }).sort((a, b) => {
            // Prioritize exact name starts
            const aStarts = a.name.toLowerCase().startsWith(lowerQuery);
            const bStarts = b.name.toLowerCase().startsWith(lowerQuery);
            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            return 0;
        });

        setSuggestions(matched.slice(0, 10)); // Top 10
        setSelectedIndex(0);
        setIsOpen(true);
    }, [query, locations]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(i => Math.min(i + 1, suggestions.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(i => Math.max(i - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (suggestions[selectedIndex]) {
                handleSelect(suggestions[selectedIndex]);
            }
        } else if (e.key === 'Escape') {
            setIsOpen(false);
        }
    };

    const handleSelect = (loc: Location) => {
        setQuery(loc.name);
        onSelect(loc);
        setIsOpen(false);
    };

    return (
        <div className="relative w-full max-w-xl">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-indigo-400" />
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => query && setIsOpen(true)}
                    // onBlur={() => setTimeout(() => setIsOpen(false), 200)} // delay for click
                    placeholder={placeholder || "Search locations (e.g. 'KK1', 'Engineering', 'Food')..."}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all text-base"
                />

                {query && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded">
                        AI Search
                    </div>
                )}
            </div>

            {isOpen && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50">
                    <div className="py-2">
                        <div className="px-4 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                            Recommended Locations
                        </div>
                        {suggestions.map((loc, index) => {
                            const Icon = typeIcons[loc.type] || MapPin;
                            const isSelected = index === selectedIndex;
                            return (
                                <button
                                    key={loc.code}
                                    onClick={() => handleSelect(loc)}
                                    onMouseEnter={() => setSelectedIndex(index)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${isSelected ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-slate-50 text-slate-700'
                                        }`}
                                >
                                    <div className={`p-2 rounded-lg ${isSelected ? 'bg-indigo-100' : 'bg-slate-100'}`}>
                                        <Icon className={`h-4 w-4 ${isSelected ? 'text-indigo-600' : 'text-slate-500'}`} />
                                    </div>
                                    <div>
                                        <div className="font-medium">{loc.name}</div>
                                        <div className="text-xs text-slate-500 flex items-center gap-1">
                                            <span className="font-mono bg-slate-100 px-1 rounded">{loc.code}</span>
                                            <span>·</span>
                                            <span className="capitalize">{loc.type}</span>
                                        </div>
                                    </div>
                                    {isSelected && (
                                        <div className="ml-auto text-xs font-medium text-indigo-600">
                                            Select ↵
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
