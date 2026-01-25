'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, X, Check, Loader2, AlertCircle } from 'lucide-react';
import { showToast } from '@/lib/hooks';
import Image from 'next/image';
import { apiClient } from '@/lib/api';

interface DocumentUploadProps {
    type: 'photo' | 'papers';
    currentValue?: string | null;
    label: string;
    onUploadSuccess: () => void;
}

export function DocumentUpload({ type, currentValue, label, onUploadSuccess }: DocumentUploadProps) {
    const [preview, setPreview] = useState<string | null>(currentValue || null);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // 1. Client-Side Validation
        // Size: 500KB
        if (file.size > 500 * 1024) {
            setError('File too large (Max 500KB)');
            showToast('error', 'File too large. Please resize your image.');
            return;
        }

        // Type: JPEG/PNG only
        if (!['image/jpeg', 'image/png'].includes(file.type)) {
            setError('Invalid format (JPG/PNG only)');
            return;
        }

        setError(null);

        // Preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setPreview(reader.result as string);
        };
        reader.readAsDataURL(file);

        // Auto Upload ? Or Manual? Let's do Manual 'Confirm Pattern' or Auto?
        // Let's do a button "Upload New Photo" to trigger input, then "Save"?
        // Actually, let's auto-upload on selection for smoother UX, but show spinner.
        uploadFile(file);
    };

    const uploadFile = async (file: File) => {
        setIsUploading(true);
        try {
            await apiClient.uploadDriverDocument(file, type);
            showToast('success', `${label} updated successfully!`);
            onUploadSuccess();
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Upload failed');
            showToast('error', err.message || 'Upload failed');
            setPreview(currentValue || null); // Revert preview on fail
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">{label}</label>

            <div className="flex items-start gap-4">
                {/* Preview Area */}
                <div className="relative w-32 h-32 bg-slate-100 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0">
                    {preview ? (
                        <Image
                            src={preview}
                            alt={label}
                            fill
                            className="object-cover"
                        />
                    ) : (
                        <div className="flex items-center justify-center w-full h-full text-slate-400">
                            <Upload className="w-8 h-8" />
                        </div>
                    )}

                    {isUploading && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <Loader2 className="w-6 h-6 text-white animate-spin" />
                        </div>
                    )}
                </div>

                {/* Controls */}
                <div className="flex-1 space-y-2">
                    <div className="text-xs text-slate-500">
                        <ul className="list-disc pl-4 space-y-1">
                            <li>Max size: 500KB</li>
                            <li>Format: JPG or PNG</li>
                        </ul>
                    </div>

                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/jpeg,image/png"
                        onChange={handleFileSelect}
                    />

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                    >
                        {currentValue ? 'Change Photo' : 'Upload Photo'}
                    </Button>

                    {error && (
                        <div className="flex items-center gap-1 text-xs text-red-600 font-medium">
                            <AlertCircle className="w-3 h-3" />
                            {error}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
