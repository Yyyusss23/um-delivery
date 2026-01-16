'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RatingStarsProps {
    value: number;
    onChange?: (rating: number) => void;
    size?: 'sm' | 'md' | 'lg';
    readonly?: boolean;
    showValue?: boolean;
    className?: string;
}

export function RatingStars({
    value,
    onChange,
    size = 'md',
    readonly = false,
    showValue = true,
    className,
}: RatingStarsProps) {
    const [hoverValue, setHoverValue] = useState(0);

    const sizeClasses = {
        sm: 'h-4 w-4',
        md: 'h-6 w-6',
        lg: 'h-8 w-8',
    };

    const displayValue = hoverValue || value;

    return (
        <div className={cn('flex items-center gap-1', className)}>
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    disabled={readonly}
                    onClick={() => onChange?.(star)}
                    onMouseEnter={() => !readonly && setHoverValue(star)}
                    onMouseLeave={() => !readonly && setHoverValue(0)}
                    className={cn(
                        'transition-all duration-150',
                        readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'
                    )}
                >
                    <Star
                        className={cn(
                            sizeClasses[size],
                            star <= displayValue
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'fill-transparent text-slate-300'
                        )}
                    />
                </button>
            ))}
            {showValue && (
                <span className={cn(
                    'ml-2 font-semibold text-slate-700',
                    size === 'sm' && 'text-xs',
                    size === 'md' && 'text-sm',
                    size === 'lg' && 'text-base'
                )}>
                    {value > 0 ? value.toFixed(1) : '—'}
                </span>
            )}
        </div>
    );
}
