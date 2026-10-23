import React from 'react';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  align?: 'left' | 'center';
}

export function SectionHeader({ eyebrow, title, description, align = 'left' }: SectionHeaderProps) {
  return (
    <div className={`mb-12 ${align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'}`}>
      <div className="label-micro mb-3">{eyebrow}</div>
      <h2 className="section-title mb-4">{title}</h2>
      <p className="text-lg leading-relaxed text-ink-600">{description}</p>
    </div>
  );
}
