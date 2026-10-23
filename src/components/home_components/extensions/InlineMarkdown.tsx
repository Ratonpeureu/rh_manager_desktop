import React from 'react';
import { parseInline } from '../utils/markdown';

interface InlineMarkdownProps {
  text: string;
}

/** Rend le gras / italique / code inline du Markdown servi . */
export function InlineMarkdown({ text }: InlineMarkdownProps) {
  const tokens = parseInline(text);

  return (
    <>
      {tokens.map((token, index) => {
        if (token.kind === 'strong') {
          return (
            <strong key={index} className="font-semibold text-ink-900">
              {token.text}
            </strong>);

        }
        if (token.kind === 'em') {
          return (
            <em key={index} className="italic">
              {token.text}
            </em>);

        }
        if (token.kind === 'code') {
          return (
            <code
              key={index}
              className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[13px] text-ink-800">
              
              {token.text}
            </code>);

        }
        return <React.Fragment key={index}>{token.text}</React.Fragment>;
      })}
    </>);

}