import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    const props = (node as { props?: { children?: ReactNode } }).props;
    return extractText(props?.children);
  }
  return '';
}

function CodeBlock({ children, className }: { children?: ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const langMatch = /language-([^\s]+)/.exec(className || '');
  const lang = langMatch ? langMatch[1] : 'code';
  const rawCode = extractText(children).replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      toast.success('代码已复制');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error('复制失败');
    }
  };

  return (
    <div
      className="my-2.5 overflow-hidden rounded-[8px] border"
      style={{
        backgroundColor: 'var(--code-bg)',
        borderColor: 'var(--oc-edge)',
      }}
    >
      <div
        className="flex h-7 items-center justify-between border-b px-3 text-[11px]"
        style={{
          borderColor: 'var(--oc-edge-muted)',
          backgroundColor: 'var(--elevated)',
          color: 'var(--muted-foreground)',
        }}
      >
        <span className="font-mono uppercase tracking-wider">{lang}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-[var(--interactive-hover)]"
          style={{ color: copied ? 'var(--status-success)' : 'var(--muted-foreground)' }}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      <pre className="m-0 overflow-x-auto px-3.5 py-2.5 font-mono text-[12.5px] leading-[1.55]">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="oc-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, [rehypeHighlight, { ignoreMissing: true }]]}
        components={{
          pre({ children }) {
            const child = Array.isArray(children) ? children[0] : children;
            if (child && typeof child === 'object' && 'props' in child) {
              const cProps = (child as { props?: { className?: string; children?: ReactNode } }).props;
              return <CodeBlock className={cProps?.className}>{cProps?.children}</CodeBlock>;
            }
            return <CodeBlock>{children}</CodeBlock>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
