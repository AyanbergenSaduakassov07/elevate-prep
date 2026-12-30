import katex from "katex";

// Escapes and code are matched first so a "$" inside them is not a delimiter.
const TOKEN = /\\[\s\S]|```[\s\S]*?```|`[^`\n]*`|\$\$([\s\S]+?)\$\$|\$((?:\\[\s\S]|[^$\\])+?)\$|\$/g;

export function latexErrors(markdown: string): string[] {
  const errors: string[] = [];
  for (const [token, display, inline] of markdown.matchAll(TOKEN)) {
    const source = display ?? inline;
    if (source === undefined) {
      if (token === "$") errors.push("unmatched $ (write \\$ for a dollar sign)");
      continue;
    }
    // "$5 to $10" pairs up as maths with a space on one side only
    if (inline !== undefined && (/^\s/.test(inline) !== /\s$/.test(inline) || /\n\s*\n/.test(inline))) {
      errors.push(`${token} does not look like maths (write \\$ for a dollar sign)`);
      continue;
    }
    try {
      katex.renderToString(source, { throwOnError: true, strict: "ignore", displayMode: display !== undefined });
    } catch (error) {
      if (!(error instanceof katex.ParseError)) throw error;
      errors.push(`bad LaTeX in ${token}: ${error.message}`);
    }
  }
  return errors;
}
