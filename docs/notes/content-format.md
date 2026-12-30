# How to hand over exam material

For the person preparing questions. No programming needed for option A.

## What to send

One folder, zipped:

```
my-mock/
  mock.json        the exam's name, sections, timing and reading passages
  questions.csv    one row per question (option A only)
  images/          every picture used by a question
```

Send your own material only, or material you have permission to use. Send it through a private channel:
it contains the answers.

## Option A: spreadsheet

1. Copy `packages/content/templates/questions.csv` and open it in Excel or Google Sheets.
2. Replace the example rows with your questions, one per row. Keep the first row (the headings).
3. Save as **CSV UTF-8**. Plain "CSV" in Excel breaks Kazakh and Russian letters.
4. Copy `packages/content/templates/mock.json` and edit the title, the minutes per section and the passages.
   Leave `"questions": []` as it is. We can do this step for you if you send the details in words.

| Column | What to put | Needed |
|---|---|---|
| `id` | A short name never used twice, e.g. `m01` | yes |
| `section` | `MATH` or `CT` (critical thinking) | yes |
| `number` | Question number inside its section: 1, 2, 3 with no gaps | yes |
| `kind` | `MCQ` (choose one) or `OPEN` (written answer) | yes |
| `stem` | The question itself | yes |
| `option_a` to `option_e` | The choices. `a` to `d`, or `a` to `e`, with no gaps, for `MCQ`; none for `OPEN` | MCQ |
| `answer` | The correct letter. Empty for `OPEN` | MCQ |
| `explanation` | Why the answer is correct. For `OPEN`, marking notes | no |
| `topic` | e.g. `Algebra` | no |
| `passage_id` | The `id` of a passage in `mock.json` | no |
| `image_file` | e.g. `images/graph1.png` | no |
| `image_alt` | A description of the picture for someone who cannot see it. Must not give away the answer | with a picture |
| `option_a_image`, `option_a_image_alt` (and b to e) | A picture as a choice | no |

A column you do not use may be deleted, except `id`, `section`, `number`, `kind`, `stem` and `answer`.

## Option B: one JSON file

For tools and transcribers. Everything goes in `mock.json`:

```json
{
  "format": "elevate-content/1",
  "mock": { "id": "mock-1", "title": "Mock 1", "version": 1, "status": "draft",
            "sections": [ { "id": "MATH", "minutes": 45 } ] },
  "passages": [ { "id": "p1", "title": "Optional title", "body": "Passage text." } ],
  "questions": [
    { "id": "m01", "section": "MATH", "number": 1, "kind": "MCQ", "topic": "Algebra", "passageId": "p1",
      "stem": "Solve $3x = 12$.",
      "image": { "file": "images/graph.png", "alt": "A straight line through the origin" },
      "options": [ { "id": "A", "text": "$4$" }, { "id": "B", "text": "$3$" },
                   { "id": "C", "text": "$9$" }, { "id": "D", "text": "$36$" } ],
      "answer": "A",
      "explanation": "Divide both sides by 3." }
  ]
}
```

`topic`, `passageId`, `image`, `explanation`, a passage `title` and an option `image` are optional.
An `OPEN` question has `"options": []` and `"answer": null`. No other fields are accepted.

## Writing text and formulas

- Formulas go between dollar signs: `$x^2 + 1$`. On a line of their own: `$$\frac{a}{b}$$`.
- A real dollar sign is written `\$`, e.g. `\$5`.
- `**bold**`, `*italic*`, lists and tables follow Markdown.
- In a JSON file every backslash is doubled (`\\frac`). In the spreadsheet it is not.
- A formula between single dollar signs stays on one line, and no digit may follow the closing `$`.
- Tabs and other invisible control characters are not accepted anywhere. Line breaks are fine.

## Pictures

PNG, JPEG or WebP, at most 5 MB each, inside the folder. SVG is not accepted.

## Draft, published and versions

- Start with `"status": "draft"` and `"version": 1`. A draft can change freely.
- `"published"` means students may take it. A published version is never edited: to fix anything,
  raise `version` by 1.

## Checking the material

Run by us (or by you, if you have the project installed):

```
pnpm --filter @elevate/content check path/to/mock.json
pnpm --filter @elevate/content check path/to/mock.json path/to/questions.csv
```

It prints `OK`, or one line per problem naming the spreadsheet row and the question, for example
`row 3 m02 questions[1].answer: MCQ answer must be one of its option letters`.
The check cannot tell whether an answer is actually correct: please proofread the answers.
Some problems only show up once others are fixed, so run it again until it says `OK`.
