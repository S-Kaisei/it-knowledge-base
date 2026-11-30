// Regression test for ADR-0012: the KaTeX that generates HTML (rehype-katex), the CSS loaded by
// app.css (`katex/dist/katex.min.css`) and the KaTeX used by content:check must be one and the same.
// KaTeX renames its HTML classes between minor versions (0.16 `overline` / `base` → 0.19
// `katex-overline` / `katex-base`), so a mismatch silently breaks rendering (e.g. no bar for \overline).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { compile } from '@mdx-js/mdx';
import { describe, expect, it } from 'vitest';
import { PROJECT_ROOT } from '../../scripts/lib/content.mjs';
import { mdxOptions } from '../../scripts/lib/mdx-options.mjs';

const rootRequire = createRequire(path.join(PROJECT_ROOT, 'package.json'));
/** Version of `katex` as resolved from the given package (i.e. the copy that package actually uses). */
const katexVersionFrom = (pkg: string): string => {
  const req = pkg === '.' ? rootRequire : createRequire(rootRequire.resolve(pkg));
  return (req('katex/package.json') as { version: string }).version;
};

/** Same specifier as the `@import` in src/styles/app.css. */
const katexCss = fs.readFileSync(rootRequire.resolve('katex/dist/katex.min.css'), 'utf8');
const cssHasClass = (cls: string) => new RegExp(`\\.${cls.replace(/[-]/g, '\\-')}(?![\\w-])`).test(katexCss);

/** Compile with the production MDX options and return the generated module source (contains the KaTeX HTML). */
async function compileMdx(source: string): Promise<string> {
  return String(await compile(source, mdxOptions()));
}

/** Class names inside `.katex-html` from the compiled MDX (className: "a b" in the JSX output). */
function katexClasses(compiled: string): Set<string> {
  const classes = new Set<string>();
  for (const m of compiled.matchAll(/className: "([^"]*)"/g)) for (const c of (m[1] ?? '').split(/\s+/)) if (c) classes.add(c);
  return classes;
}

// Classes KaTeX emits without a standalone rule: TeX atom classes (ordinary, binary, relation, …) carry
// semantics and are styled only in combination; `cjk_fallback` marks CJK text in \text{} for page CSS.
const UNSTYLED_CLASSES = new Set(['mord', 'mopen', 'mclose', 'mbin', 'mrel', 'mop', 'mpunct', 'minner', 'mtight', 'text', 'cjk_fallback']);

describe('KaTeX version (ADR-0012)', () => {
  it('rehype-katex, remark-math (micromark-extension-math) and the top-level katex resolve to the same version', () => {
    const top = katexVersionFrom('.');
    expect(katexVersionFrom('rehype-katex')).toBe(top);
    expect(katexVersionFrom('micromark-extension-math')).toBe(top);
  });

  it('\\overline{A} is emitted with the classes the bundled CSS draws the bar for', async () => {
    const compiled = await compileMdx('$\\overline{A}$\n');
    const classes = katexClasses(compiled);
    expect(classes).toContain('overline-line');
    // The CSS targets `.<wrapper> .overline-line`; the wrapper class must be present in the HTML.
    const wrappers = [...katexCss.matchAll(/\.([\w-]+) \.overline-line/g)].map((m) => m[1]);
    expect(wrappers.length).toBeGreaterThan(0);
    expect(wrappers.some((w) => w !== undefined && classes.has(w))).toBe(true);
  });

  it('every structural class in the generated math HTML has a rule in katex.min.css', async () => {
    const compiled = await compileMdx(
      ['$$', '\\overline{A} + \\underline{B} = \\dfrac{a}{b} \\times \\sqrt{x} \\oplus \\sum_{i=1}^{n} x_i^2 \\text{（例）}', '$$', ''].join('\n'),
    );
    const classes = [...katexClasses(compiled)].filter((c) => !UNSTYLED_CLASSES.has(c));
    expect(classes).toEqual(expect.arrayContaining(['katex-display', 'base', 'strut', 'vlist']));
    expect(classes.filter((c) => !cssHasClass(c))).toEqual([]);
  });
});
