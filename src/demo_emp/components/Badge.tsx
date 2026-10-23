import React from 'react';
type Tone = 'accent' | 'success' | 'danger' | 'warn' | 'neutral';
export function Badge({
  label,
  tone = 'neutral'



}: {label: string;tone?: Tone;}) {
  const className = {
    accent: 'tag-accent',
    success: 'tag-success',
    danger: 'tag-danger',
    warn: 'tag-warn',
    neutral: 'tag'
  }[tone];
  return <span className={className}>{label}</span>;
}