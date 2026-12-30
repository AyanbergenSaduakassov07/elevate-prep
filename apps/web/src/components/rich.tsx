import "katex/dist/katex.min.css";
import Markdown, { type Components } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

const block: Components = {
  p: ({ node: _, ...props }) => <p className="mb-3 last:mb-0" {...props} />,
  table: ({ node: _, ...props }) => <div className="mb-3 overflow-x-auto"><table className="border-collapse text-left" {...props} /></div>,
  th: ({ node: _, ...props }) => <th className="border border-control bg-sunken px-3 py-1" {...props} />,
  td: ({ node: _, ...props }) => <td className="border border-control px-3 py-1" {...props} />,
  ul: ({ node: _, ...props }) => <ul className="mb-3 list-disc pl-5" {...props} />,
  ol: ({ node: _, ...props }) => <ol className="mb-3 list-decimal pl-5" {...props} />,
};
const inline: Components = { p: ({ children }) => <>{children}</> };

/** Markdown with GitHub tables and $..$ / $$..$$ math. Raw HTML is never rendered; links and images are dropped. */
export function Rich({ text, inline: isInline = false }: { text: string; inline?: boolean }) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      skipHtml
      disallowedElements={["a", "img"]}
      unwrapDisallowed
      components={isInline ? inline : block}
    >
      {text}
    </Markdown>
  );
}
