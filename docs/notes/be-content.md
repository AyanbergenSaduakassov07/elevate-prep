# be-content: unverified and open

- UNVERIFIED: the client's real material. Only `content/seed` (converted in a test) and small fixtures were checked.
- UNVERIFIED: a CSV saved by real Excel or Google Sheets. BOM, `;` delimiter and quoting are tested on hand-made input.
- UNVERIFIED: import from `apps/web` (Vite dev and production build). The package ships `.ts` source and was run
  under plain Node 24 through the CLI. It reads the file system, so import it from server code only.
- Not done: writing content to the database (`question_versions`, assets). Status and version rules are the
  pure function `versionErrors`; the database side must call it or enforce the same rule.
- Not done: official section sizes and timings are not enforced (not verified facts).
- Numbering must have no gaps per section but may start anywhere, so a missing first question is not caught.
- An image replaced under the same file name in a published version is not detected.
- Image type is judged by file extension, not file content.
- Markdown may contain raw HTML; the renderer must not pass it through.
- A single-backslash `
...` command inside `$$` is caught by a list of known commands, not for every case (e.g. one right at the start of a fenced block).
