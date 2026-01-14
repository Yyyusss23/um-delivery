import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface TypographySpecimenProps {
  name: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: string;
  weightName: string;
  sampleText: string;
  useCase: string;
}

export function TypographySpecimen({
  name,
  fontSize,
  lineHeight,
  fontWeight,
  weightName,
  sampleText,
  useCase,
}: TypographySpecimenProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCSS = async () => {
    const cssText = `font-size: ${fontSize};\nline-height: ${lineHeight};\nfont-weight: ${fontWeight};`;
    await navigator.clipboard.writeText(cssText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 hover:border-blue-200 transition-colors duration-200">
      <div className="flex flex-col lg:flex-row lg:items-start gap-6">
        {/* Specifications */}
        <div className="lg:w-64 flex-shrink-0">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-1">{name}</h3>
              <p className="text-sm text-gray-500">{useCase}</p>
            </div>
            <button
              onClick={handleCopyCSS}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              title="Copy CSS"
            >
              {copied ? (
                <Check size={18} className="text-green-600" />
              ) : (
                <Copy size={18} className="text-gray-400" />
              )}
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
              <span className="text-xs text-gray-600 font-medium">Size</span>
              <span className="text-sm text-gray-900 font-mono">{fontSize}</span>
            </div>
            <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
              <span className="text-xs text-gray-600 font-medium">Line Height</span>
              <span className="text-sm text-gray-900 font-mono">{lineHeight}</span>
            </div>
            <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
              <span className="text-xs text-gray-600 font-medium">Weight</span>
              <span className="text-sm text-gray-900 font-mono">{weightName} ({fontWeight})</span>
            </div>
          </div>
        </div>

        {/* Sample Text */}
        <div className="flex-1 min-w-0 pt-2">
          <p
            className="text-gray-900 break-words"
            style={{
              fontSize,
              lineHeight,
              fontWeight,
            }}
          >
            {sampleText}
          </p>
          
          {/* Size Reference */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span className="font-mono">
                {fontSize} / {lineHeight}
              </span>
              <span>•</span>
              <span>
                {(parseFloat(fontSize) / 16).toFixed(2)}rem / {(parseFloat(lineHeight) / 16).toFixed(2)}rem
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
