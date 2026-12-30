import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Rich } from "./rich";

const html = (text: string) => renderToStaticMarkup(<Rich text={text} />);

test("renders math and tables", () => {
  expect(html("Solve $x^2$ and\n\n$$y=1$$")).toContain('class="katex');
  expect(html("| a | b |\n|---|---|\n| 1 | 2 |")).toContain("<table");
});

test("never renders raw HTML, links or images", () => {
  const out = html('<script>alert(1)</script> <b onclick="x()">hi</b> [l](javascript:alert(1)) ![i](http://e.test/a.png)');
  expect(out).not.toMatch(/<script|<b |onclick|href=|<img/);
});
