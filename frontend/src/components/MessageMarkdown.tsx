import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function MessageMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        table: ({ children, ...props }) => (
          <div className="max-w-full overflow-x-auto">
            <table {...props} className="w-full text-left text-xs">{children}</table>
          </div>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
