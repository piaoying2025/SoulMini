import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#0F172A]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownBlock({ content, className = '' }: { content: string; className?: string }) {
  const lines = (content ?? '').split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keyBase: number) => {
    if (!listItems) return;
    if (listItems.ordered) {
      blocks.push(
        <ol
          key={`ol-${keyBase}`}
          className="my-4 space-y-2.5 pl-5 list-decimal text-[15px] leading-7 text-slate-700"
        >
          {listItems.items.map((item, i) => (
            <li key={i} className="pl-1">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul
          key={`ul-${keyBase}`}
          className="my-4 space-y-2.5 pl-5 list-disc text-[15px] leading-7 text-slate-700 marker:text-slate-400"
        >
          {listItems.items.map((item, i) => (
            <li key={i} className="pl-1">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
    }
    listItems = null;
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(idx);
      blocks.push(
        <h4
          key={`h4-${idx}`}
          className="mt-6 mb-2.5 text-[16px] font-semibold tracking-tight text-[#0F172A] first:mt-0"
        >
          {renderInline(line.slice(4))}
        </h4>
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushList(idx);
      blocks.push(
        <h3
          key={`h3-${idx}`}
          className="mt-7 mb-3 text-lg font-editorial font-bold text-[#0F172A] first:mt-0"
        >
          {renderInline(line.slice(3))}
        </h3>
      );
      return;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!listItems || listItems.ordered) {
        flushList(idx);
        listItems = { ordered: false, items: [] };
      }
      listItems.items.push(line.slice(2));
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (!listItems || !listItems.ordered) {
        flushList(idx);
        listItems = { ordered: true, items: [] };
      }
      listItems.items.push(orderedMatch[1]);
      return;
    }

    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className="my-3 text-[15px] leading-[1.78] text-slate-700 first:mt-0">
        {renderInline(line)}
      </p>
    );
  });

  flushList(lines.length);

  return <div className={`max-w-[70ch] ${className}`}>{blocks}</div>;
}
