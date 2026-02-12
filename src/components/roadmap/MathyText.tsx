"use client";

import type { ReactElement } from "react";
import { InlineMath } from "react-katex";
import asciimathToLatex from "asciimath-to-latex";

function isMathy(s: string) {
  return /[=^()+\-*/]|sqrt|sin|cos|tan|ln|log|\d/.test(s);
}

function renderMaybeMath(fragment: string, key: string): ReactElement {
  const trimmed = fragment.trim();
  if (!trimmed) return <span key={key}>{fragment}</span>;

  // If the fragment looks like math, try AsciiMath -> LaTeX, then KaTeX.
  if (isMathy(trimmed)) {
    try {
      const latex = asciimathToLatex(trimmed);
      return (
        <span key={key} className="whitespace-pre-wrap">
          <InlineMath math={latex} />
        </span>
      );
    } catch {
      // Fall back to plain text if conversion/render fails.
    }
  }

  return (
    <span key={key} className="whitespace-pre-wrap">
      {fragment}
    </span>
  );
}

// Heuristic: find math-ish substrings inside normal sentences and render those via KaTeX.
// Also supports explicit $...$ inline TeX segments.
export function MathyText({ text }: { text: string }) {
  const lines = (text ?? "").split("\n");
  return (
    <div className="space-y-2">
      {lines.map((line, lineIdx) => {
        // First: explicit TeX segments: ... $x^2$ ...
        const parts: Array<{ kind: "text" | "tex"; value: string }> = [];
        const re = /\$([^$]+)\$/g;
        let last = 0;
        let m: RegExpExecArray | null;
        while ((m = re.exec(line))) {
          if (m.index > last) parts.push({ kind: "text", value: line.slice(last, m.index) });
          parts.push({ kind: "tex", value: m[1] });
          last = m.index + m[0].length;
        }
        if (last < line.length) parts.push({ kind: "text", value: line.slice(last) });

        const rendered: ReactElement[] = [];
        for (let idx = 0; idx < parts.length; idx++) {
          const p = parts[idx];
          if (p.kind === "tex") {
            try {
              rendered.push(
                <span key={`l${lineIdx}-tex-${idx}`} className="whitespace-pre-wrap">
                  <InlineMath math={p.value} />
                </span>,
              );
            } catch {
              rendered.push(<span key={`l${lineIdx}-texfail-${idx}`}>{`$${p.value}$`}</span>);
            }
            continue;
          }

          // Next: heuristic math chunks inside text.
          // Matches examples like:
          // f(x)=sqrt(5-x), g(x)=1/(x-2), (f∘g)(x), x^2, 1/(x-2)
          const chunkRe =
            /(sqrt\([^\)]*\)|[a-zA-Z]\([^\)]*\)\s*=\s*[^,.;]+|\([^\)]*\)\([^\)]*\)|[a-zA-Z]\([^\)]*\)|\d+\s*\/\s*\([^\)]*\)|\d+\s*\/\s*\d+|[a-zA-Z]+\^\d+)/g;
          let prev = 0;
          let mm: RegExpExecArray | null;
          while ((mm = chunkRe.exec(p.value))) {
            if (mm.index > prev) {
              rendered.push(
                <span key={`l${lineIdx}-t-${idx}-${prev}`}>{p.value.slice(prev, mm.index)}</span>,
              );
            }
            rendered.push(renderMaybeMath(mm[0], `l${lineIdx}-m-${idx}-${mm.index}`));
            prev = mm.index + mm[0].length;
          }
          if (prev < p.value.length) {
            rendered.push(<span key={`l${lineIdx}-tail-${idx}`}>{p.value.slice(prev)}</span>);
          }
        }

        return (
          <div key={`line-${lineIdx}`} className="leading-6">
            {rendered.length ? rendered : <span>&nbsp;</span>}
          </div>
        );
      })}
    </div>
  );
}
