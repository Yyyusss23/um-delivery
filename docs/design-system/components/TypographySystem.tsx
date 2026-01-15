import { TypographySpecimen } from './TypographySpecimen';
import { Type } from 'lucide-react';

interface TypeStyle {
  name: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: string;
  weightName: string;
  sampleText: string;
  useCase: string;
}

export function TypographySystem() {
  const typeStyles: TypeStyle[] = [
    {
      name: 'Display Large',
      fontSize: '48px',
      lineHeight: '56px',
      fontWeight: '700',
      weightName: 'Bold',
      sampleText: 'Welcome to UM Delivery',
      useCase: 'Hero sections, landing pages',
    },
    {
      name: 'Display Medium',
      fontSize: '36px',
      lineHeight: '44px',
      fontWeight: '700',
      weightName: 'Bold',
      sampleText: 'Fresh Food Delivered Fast',
      useCase: 'Page titles, major sections',
    },
    {
      name: 'Heading 1',
      fontSize: '32px',
      lineHeight: '40px',
      fontWeight: '700',
      weightName: 'Bold',
      sampleText: 'Your Orders',
      useCase: 'Main page headings',
    },
    {
      name: 'Heading 2',
      fontSize: '24px',
      lineHeight: '32px',
      fontWeight: '600',
      weightName: 'Semibold',
      sampleText: 'Order Summary',
      useCase: 'Section headings',
    },
    {
      name: 'Heading 3',
      fontSize: '20px',
      lineHeight: '28px',
      fontWeight: '600',
      weightName: 'Semibold',
      sampleText: 'Restaurant Details',
      useCase: 'Subsection headings',
    },
    {
      name: 'Body Large',
      fontSize: '16px',
      lineHeight: '24px',
      fontWeight: '400',
      weightName: 'Regular',
      sampleText: 'Your order will be delivered in 30-45 minutes. Track your driver in real-time.',
      useCase: 'Main body text, descriptions',
    },
    {
      name: 'Body Medium',
      fontSize: '14px',
      lineHeight: '20px',
      fontWeight: '400',
      weightName: 'Regular',
      sampleText: 'Standard delivery fee applies. Free delivery on orders above RM20.',
      useCase: 'Secondary body text, form labels',
    },
    {
      name: 'Body Small',
      fontSize: '12px',
      lineHeight: '16px',
      fontWeight: '400',
      weightName: 'Regular',
      sampleText: 'Additional charges may apply for late-night deliveries and special requests.',
      useCase: 'Helper text, small paragraphs',
    },
    {
      name: 'Caption',
      fontSize: '11px',
      lineHeight: '16px',
      fontWeight: '400',
      weightName: 'Regular',
      sampleText: 'Last updated 2 minutes ago',
      useCase: 'Timestamps, metadata, captions',
    },
    {
      name: 'Label',
      fontSize: '13px',
      lineHeight: '20px',
      fontWeight: '500',
      weightName: 'Medium',
      sampleText: 'ORDER STATUS',
      useCase: 'Input labels, button text, tags',
    },
  ];

  const fontWeights = [
    { name: 'Regular', weight: '400', usage: 'Body text, paragraphs' },
    { name: 'Medium', weight: '500', usage: 'Labels, emphasis' },
    { name: 'Semibold', weight: '600', usage: 'Subheadings, important text' },
    { name: 'Bold', weight: '700', usage: 'Headings, titles' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-3">
          <Type className="w-8 h-8 text-blue-600" />
          <h1 className="text-4xl font-bold text-gray-900">UM Delivery Typography System</h1>
        </div>
        <p className="text-lg text-gray-600">Comprehensive type scale and font specifications for consistent text hierarchy</p>
      </div>

      {/* Font Family Section */}
      <section className="mb-12 bg-white rounded-xl p-8 border border-gray-200">
        <h2 className="text-2xl font-semibold text-gray-900 mb-6">Font Family</h2>
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <div className="mb-3">
              <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full mb-2">
                Primary Font
              </span>
              <h3 className="text-3xl font-normal text-gray-900">Inter</h3>
            </div>
            <p className="text-gray-600 mb-4">Used for UI elements and body text throughout the application</p>
            <div className="text-gray-900 font-normal">
              <p className="mb-1">ABCDEFGHIJKLMNOPQRSTUVWXYZ</p>
              <p className="mb-1">abcdefghijklmnopqrstuvwxyz</p>
              <p>0123456789 !@#$%^&*()</p>
            </div>
          </div>
          <div>
            <div className="mb-3">
              <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full mb-2">
                Display Font
              </span>
              <h3 className="text-3xl font-bold text-gray-900">Inter Bold</h3>
            </div>
            <p className="text-gray-600 mb-4">Used for headings, titles, and emphasis</p>
            <div className="text-gray-900 font-bold">
              <p className="mb-1">ABCDEFGHIJKLMNOPQRSTUVWXYZ</p>
              <p className="mb-1">abcdefghijklmnopqrstuvwxyz</p>
              <p>0123456789 !@#$%^&*()</p>
            </div>
          </div>
        </div>
      </section>

      {/* Type Scale Section */}
      <section className="mb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Type Scale</h2>
          <p className="text-gray-600">All text styles with their specifications and use cases</p>
        </div>
        <div className="space-y-6">
          {typeStyles.map((style) => (
            <TypographySpecimen
              key={style.name}
              name={style.name}
              fontSize={style.fontSize}
              lineHeight={style.lineHeight}
              fontWeight={style.fontWeight}
              weightName={style.weightName}
              sampleText={style.sampleText}
              useCase={style.useCase}
            />
          ))}
        </div>
      </section>

      {/* Font Weights Section */}
      <section className="mb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Font Weights</h2>
          <p className="text-gray-600">Available font weight values and their applications</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {fontWeights.map((weight) => (
            <div key={weight.name} className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="mb-4">
                <div 
                  className="text-4xl text-gray-900 mb-2"
                  style={{ fontWeight: weight.weight }}
                >
                  Aa
                </div>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{weight.name}</h3>
              <p className="text-sm text-gray-600 mb-3">{weight.usage}</p>
              <div className="pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-500 font-medium">Weight: </span>
                <span className="text-xs text-gray-700 font-mono">{weight.weight}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Usage Guidelines */}
      <section className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-8 border border-blue-100">
        <h2 className="text-2xl font-semibold text-gray-900 mb-6">Typography Guidelines</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg p-5">
            <h3 className="font-semibold text-gray-900 mb-2">Hierarchy</h3>
            <p className="text-sm text-gray-600">Maintain clear visual hierarchy using the type scale. Limit to 2-3 text styles per section.</p>
          </div>
          <div className="bg-white rounded-lg p-5">
            <h3 className="font-semibold text-gray-900 mb-2">Readability</h3>
            <p className="text-sm text-gray-600">Use Body Large (16px) for main content. Ensure sufficient line height for comfortable reading.</p>
          </div>
          <div className="bg-white rounded-lg p-5">
            <h3 className="font-semibold text-gray-900 mb-2">Consistency</h3>
            <p className="text-sm text-gray-600">Apply the same text style for similar elements throughout the application for consistency.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
