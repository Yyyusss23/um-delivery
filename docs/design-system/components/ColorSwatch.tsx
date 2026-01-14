import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface ColorSwatchProps {
  name: string;
  hex: string;
  description?: string;
}

export function ColorSwatch({ name, hex, description }: ColorSwatchProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyHex = async () => {
    await navigator.clipboard.writeText(hex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Determine if we should use dark text on this background
  const isDarkText = (hexColor: string) => {
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6;
  };

  const textColor = isDarkText(hex) ? '#1E293B' : '#FFFFFF';

  return (
    <div className="bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
      {/* Color Preview */}
      <div 
        className="h-32 relative group cursor-pointer"
        style={{ backgroundColor: hex }}
        onClick={handleCopyHex}
      >
        <div 
          className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.1)' }}
        >
          {copied ? (
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/90">
              <Check size={18} className="text-green-600" />
              <span className="text-sm font-medium text-gray-900">Copied!</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/90">
              <Copy size={18} className="text-gray-600" />
              <span className="text-sm font-medium text-gray-900">Copy Hex</span>
            </div>
          )}
        </div>
        
        {/* Hex code overlay */}
        <div className="absolute bottom-3 left-3">
          <span 
            className="text-xs font-mono font-semibold px-2 py-1 rounded"
            style={{ 
              backgroundColor: isDarkText(hex) ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.2)',
              color: textColor 
            }}
          >
            {hex}
          </span>
        </div>
      </div>

      {/* Color Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-1">{name}</h3>
        {description && (
          <p className="text-sm text-gray-600">{description}</p>
        )}
        
        {/* RGB Values */}
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">RGB:</span>
            <span className="text-xs text-gray-700 font-mono">
              {parseInt(hex.slice(1, 3), 16)}, {parseInt(hex.slice(3, 5), 16)}, {parseInt(hex.slice(5, 7), 16)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
