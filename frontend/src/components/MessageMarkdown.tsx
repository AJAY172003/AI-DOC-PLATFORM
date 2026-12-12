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
        p: ({ children, ...props }) => <p {...props} className="my-3 leading-7 first:mt-0 last:mb-0">{children}</p>,
        h1: ({ children, ...props }) => <h1 {...props} className="mb-3 mt-6 text-xl font-semibold leading-snug first:mt-0">{children}</h1>,
        h2: ({ children, ...props }) => <h2 {...props} className="mb-2 mt-6 text-lg font-semibold leading-snug first:mt-0">{children}</h2>,
        h3: ({ children, ...props }) => <h3 {...props} className="mb-2 mt-5 text-base font-semibold leading-snug first:mt-0">{children}</h3>,
        h4: ({ children, ...props }) => <h4 {...props} className="mb-2 mt-4 text-sm font-semibold first:mt-0">{children}</h4>,
        ul: ({ children, ...props }) => <ul {...props} className="my-3 list-disc space-y-1.5 pl-6">{children}</ul>,
        ol: ({ children, ...props }) => <ol {...props} className="my-3 list-decimal space-y-1.5 pl-6">{children}</ol>,
        li: ({ children, ...props }) => <li {...props} className="pl-1 leading-7 marker:text-[#819687]">{children}</li>,
        blockquote: ({ children, ...props }) => <blockquote {...props} className="my-4 border-l-2 border-[#cbdacb] pl-4 text-[#65776a]">{children}</blockquote>,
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
