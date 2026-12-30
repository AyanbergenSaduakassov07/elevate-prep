Read AGENTS.md first. Then read these sections of docs/product/DIRECTIVE.md: 2.1, 4 (Experience Two).

Task: Write an original practice set as JSON: 30 mathematics MCQs (4 or 5 options, no calculator needed, LaTeX for maths), 33 critical-thinking MCQs with short passages you write, 1 open question. Each has id, subject, topic, difficulty, options, correct answer, explanation. Do not copy any published question. Add a small script check.mjs that validates counts, unique ids and answer indices, and run it. Re-solve every maths question independently and report mismatches.

You may write only: content/seed/. Other agents are working in parallel on other paths. Commit your files on your branch (no push).
Done when: the files exist and any check named in the task was run and passed. Check current library docs before using an API.
Report back: 5-line summary, commit hash, exact check output, what you skipped.
