import React from 'react';
import { InfoIcon } from 'lucide-react';
import type { DocBlock } from '../types/extension';
import { InlineMarkdown } from './InlineMarkdown';

interface DocBlocksProps {
  blocks: DocBlock[];
  /** Couleur de signature de l'extension : puces, numéros, filet de note. */
  accent: string;
}

export function DocBlocks({ blocks, accent }: DocBlocksProps) {
  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const key = `${block.kind}-${index}`;

        if (block.kind === 'h3') {
          return (
            <h3
              key={key}
              className="pt-3 font-display text-[19px] font-semibold tracking-tight text-ink-900">
              
              <InlineMarkdown text={block.text ?? ''} />
            </h3>);

        }

        if (block.kind === 'p') {
          return (
            <p key={key} className="max-w-3xl text-[15px] leading-7 text-ink-600">
              <InlineMarkdown text={block.text ?? ''} />
            </p>);

        }

        if (block.kind === 'ul') {
          return (
            <ul key={key} className="max-w-3xl space-y-2">
              {block.items?.map((item, itemIndex) =>
              <li
                key={`${key}-${itemIndex}`}
                className="flex gap-3 text-[15px] leading-7 text-ink-600">
                
                  <span
                  className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                  aria-hidden="true" />
                
                  <span className="flex-1">
                    <InlineMarkdown text={item} />
                  </span>
                </li>
              )}
            </ul>);

        }

        if (block.kind === 'ol') {
          return (
            <ol key={key} className="max-w-3xl space-y-2.5">
              {block.items?.map((item, itemIndex) =>
              <li
                key={`${key}-${itemIndex}`}
                className="flex gap-3 text-[15px] leading-7 text-ink-600">
                
                  <span
                  className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold"
                  style={{ backgroundColor: `${accent}1a`, color: accent }}>
                  
                    {itemIndex + 1}
                  </span>
                  <span className="flex-1">
                    <InlineMarkdown text={item} />
                  </span>
                </li>
              )}
            </ol>);

        }

        if (block.kind === 'note') {
          return (
            <div
              key={key}
              className="flex max-w-3xl gap-3 rounded-xl border border-ink-200 bg-ink-50 p-4"
              style={{ borderLeft: `3px solid ${accent}` }}>
              
              <InfoIcon
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: accent }}
                aria-hidden="true" />
              
              <p className="text-[14px] leading-6 text-ink-700">
                <InlineMarkdown text={block.text ?? ''} />
              </p>
            </div>);

        }

        return (
          <div key={key} className="max-w-3xl overflow-x-auto rounded-xl border border-ink-200">
            <table className="w-full text-start text-sm">
              <thead className="bg-ink-50">
                <tr>
                  {block.head?.map((cell, cellIndex) =>
                  <th
                    key={`${key}-h-${cellIndex}`}
                    scope="col"
                    className="px-4 py-3 font-semibold text-ink-900">
                    
                      <InlineMarkdown text={cell} />
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {block.rows?.map((row, rowIndex) =>
                <tr key={`${key}-r-${rowIndex}`} className="border-t border-ink-200">
                    {row.map((cell, cellIndex) =>
                  <td
                    key={`${key}-r-${rowIndex}-${cellIndex}`}
                    className={
                    cellIndex === 0 ?
                    'px-4 py-3 align-top font-medium text-ink-900' :
                    'px-4 py-3 align-top text-ink-600'
                    }>
                    
                        <InlineMarkdown text={cell} />
                      </td>
                  )}
                  </tr>
                )}
              </tbody>
            </table>
          </div>);

      })}
    </div>);

}