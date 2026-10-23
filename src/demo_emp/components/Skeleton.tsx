import React from 'react';
export function Skeleton({ height = 'h-10' }: {height?: string;}) {
  return <div className={`w-full rounded-xl animate-shimmer ${height}`} />;
}
export function SkeletonList({
  count = 3,
  height = 'h-16'



}: {count?: number;height?: string;}) {
  return (
    <div className="space-y-3">
      {Array.from({
        length: count
      }).map((_, i) =>
      <Skeleton key={i} height={height} />
      )}
    </div>);

}