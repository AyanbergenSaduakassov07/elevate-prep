import katex from "katex";

// Escapes and code are matched first so a "$" inside them is not a delimiter.
const TOKEN = /\\[\s\S]|```[\s\S]*?```|`[^`\n]*`|\$\$([\s\S]+?)\$\$|\$((?:\\[\s\S]|[^$\\])+?)\$|\$/g;

// What is left of \neq, \nabla, \nu... after JSON turns a single-backslash "\n" into a line break
const LOST_COMMAND = /\n(abla|e|earrow|eg|eq|ewline|exists|geq|i|leq|mid|ot|otin|parallel|subseteq|u|warrow|rightarrow|leftarrow|Rightarrow)(?![A-Za-z])/;

function lostCommand(display: string): string | undefined {
  // the line breaks just inside a $$ block fence are layout, so "$$\nu = 1\n$$" is fine
  const body = display.replace(/\r\n/g, "\n").replace(/^\n([\s\S]*)\n[ \t]*$/, "$1");
  return LOST_COMMAND.exec(body)?.[1];
}

export function latexErrors(markdown: string): string[] {
  const errors: string[] = [];
  for (const match of markdown.matchAll(TOKEN)) {
    const [token, display, inline] = match;
    const source = display ?? inline;
    if (source === undefined) {
      if (token === "$") errors.push("unmatched $ (write \\$ for a dollar sign)");
      continue;
    }
    if (inline !== undefined) {
      if (/[\r\n]/.test(inline)) {
        errors.push(`newline inside $...$ in ${token} (double the backslash in \\n commands; write \\$ for a dollar sign)`);
        continue;
      }
      // "$5 to $10" pairs up as maths: space on one side only, or a digit right after the closing $
      const digitAfter = /\d/.test(markdown.charAt(match.index + token.length));
      if (digitAfter || /^\s/.test(inline) !== /\s$/.test(inline)) {
        const why = digitAfter ? "is followed by a digit" : "does not look like maths";
        errors.push(`${token} ${why} (write \\$ for a dollar sign)`);
        continue;
      }
    }
    const lost = display === undefined ? undefined : lostCommand(display);
    if (lost !== undefined) {
      errors.push(`a line in $$...$$ starts with "${lost}": write \\\\n${lost} for the command, or indent the line`);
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
