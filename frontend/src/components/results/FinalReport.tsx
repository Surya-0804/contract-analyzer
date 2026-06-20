import { type ReactNode, useMemo } from "react";

interface FinalReportProps {
  markdown: string;
}

function renderInline(text: string): ReactNode[] {
  const chunks: ReactNode[] = [];
  const parts = text.split(/(\*\*[^*]+\*\*)/g);

  parts.forEach((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      chunks.push(
        <strong key={`${index}-${part}`}>{part.slice(2, -2)}</strong>,
      );
      return;
    }

    chunks.push(part);
  });

  return chunks;
}

export function FinalReport({ markdown }: FinalReportProps) {
  const content = useMemo(() => {
    const lines = markdown.split(/\r?\n/);
    const blocks: ReactNode[] = [];
    let listItems: ReactNode[] = [];
    let paragraphLines: string[] = [];

    const flushParagraph = () => {
      if (paragraphLines.length === 0) {
        return;
      }

      blocks.push(
        <p key={`p-${blocks.length}`}>
          {renderInline(paragraphLines.join(" "))}
        </p>,
      );
      paragraphLines = [];
    };

    const flushList = () => {
      if (listItems.length === 0) {
        return;
      }

      blocks.push(<ul key={`ul-${blocks.length}`}>{listItems}</ul>);
      listItems = [];
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      if (!trimmed) {
        flushParagraph();
        flushList();
        return;
      }

      if (trimmed.startsWith("# ")) {
        flushParagraph();
        flushList();
        blocks.push(<h1 key={`h1-${index}`}>{trimmed.slice(2)}</h1>);
        return;
      }

      if (trimmed.startsWith("## ")) {
        flushParagraph();
        flushList();
        blocks.push(<h2 key={`h2-${index}`}>{trimmed.slice(3)}</h2>);
        return;
      }

      if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
        flushParagraph();
        listItems.push(
          <li key={`li-${index}`}>{renderInline(trimmed.slice(2))}</li>,
        );
        return;
      }

      paragraphLines.push(trimmed);
    });

    flushParagraph();
    flushList();

    return blocks;
  }, [markdown]);

  return (
    <section className="panel">
      <div className="panel__heading">
        <div>
          <p className="eyebrow">Generated report</p>
          <h2>Markdown summary</h2>
        </div>
      </div>

      <div className="report-markdown">{content}</div>
    </section>
  );
}
