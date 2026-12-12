import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Root, RootContent } from 'mdast';

// Allow line breaks commonly used inside Markdown table cells without rendering HTML.
function remarkTableBreaks() {
  return (tree: Root) => {
    function visit(node: { children?: unknown[] }) {
      if (!node.children) return;
      node.children = node.children.map((child) => {
        const item = child as { type: string; value?: string; children?: unknown[] };
        if (item.type === 'html' && /^<br\s*\/?>$/i.test(item.value ?? '')) {
          return { type: 'break' };
        }
        visit(item);
        return item;
      });
    }
    visit(tree as { children: RootContent[] });
  };
}

export function MessageMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkTableBreaks]}
      components={{
        table: ({ children, ...props }) => (
          <div className="my-4 max-w-full overflow-x-auto rounded-lg border border-[#dfe7de]">
            <table {...props} className="w-full min-w-[34rem] border-collapse text-left text-sm leading-relaxed">{children}</table>
          </div>
        ),
        th: ({ children, ...props }) => <th {...props} className="border-b border-r border-[#dfe7de] bg-[#f3f7f2] px-4 py-3 align-top font-semibold text-[#344b3a] last:border-r-0">{children}</th>,
        td: ({ children, ...props }) => <td {...props} className="min-w-[10rem] border-b border-r border-[#e8ede7] px-4 py-3 align-top text-[#435047] last:border-r-0">{children}</td>,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
