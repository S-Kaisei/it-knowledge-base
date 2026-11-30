# 0012. KaTeX のバージョン統一と CJK 対応の強調記法

- ステータス：Accepted
- 日付：2026-12-01

## コンテキスト

- **KaTeX**：ADR-0002 ではトップレベルの `katex` を 0.19.1 に固定し、`src/styles/app.css` はその `katex.min.css` を読み込んでいた。一方、数式の HTML を生成する `rehype-katex@7.0.1` は `katex@^0.16` に依存し、`bun.lock` では入れ子の `katex@0.16.47` が使われていた。0.17 以降は HTML のクラス名が変わっている（例：`base` → `katex-base`、`strut` → `katex-strut`、`\overline` の `overline` → `katex-overline`）。そのため 0.16 の HTML に 0.19 の CSS が当たり、`\overline` の上線が描画されないなどの不具合が起きていた。`content:check` の数式検証（`scripts/lib/validate.mjs`）もトップレベルの 0.19.1 で動いており、ビルドとは別の版で検証していた。
- **強調記法**：CommonMark の flanking 規則では、閉じ `**` の直前が約物（`）` `。` など）で直後が文字の場合、強調として閉じない。例：`**共通の値（キー）**で` は `**` がそのまま表示される。日本語の記事では頻出する（2026-12-01 時点で記事 23 本・約 110 か所）。

## 決定

1. トップレベルの `katex` を **0.16.47**（rehype-katex が解決する版と同一）に固定する。HTML 生成（rehype-katex）・CSS（`katex/dist/katex.min.css`）・`content:check` の検証が同じ 1 つの KaTeX を使う。`tests/unit/katex-version.test.ts` が版の一致と、`\overline` の出力クラスが CSS に存在することを検証する。
2. MDX パイプライン（`scripts/lib/mdx-options.mjs`）に **`remark-cjk-friendly` 2.3.4**（MIT、micromark 拡張 `micromark-extension-cjk-friendly` 2.0.2）を追加する。peer 依存は `unified@^11`・`micromark@^4` で、`@mdx-js/mdx@3.1.1`（remark-parse 11 / micromark 4）と合う。

## 理由

- rehype-katex 7 が宣言する範囲は `katex@^0.16` であり、0.16.47 に合わせるのは宣言範囲内の変更で済む。現在の記事で使っている TeX コマンド（`\times`、`\text`、`\dfrac`、`\oplus`、`\sqrt` など）はすべて 0.16 で描画でき、`content:check` で確認した。
- `remark-cjk-friendly` は CommonMark の CJK 強調問題を対象にした拡張で、英語など非 CJK の強調の解釈は変えない。記事の書き方（`**` の前後に空白を入れる・HTML タグを使う）で回避するより、パイプライン側で直す方が執筆の負担と見落としが少ない。

## 代替案

| 案 | 不採用理由 |
| --- | --- |
| bun の `overrides` で rehype-katex に katex 0.19.1 を使わせる | rehype-katex 7 の宣言範囲（`^0.16`）外の組み合わせになり、上流で検証されていない。0.19 系の CSS は使えるが、rehype-katex の更新で 0.19 系に対応した時点で切り替えるほうが安全 |
| CSS だけ 0.16.47 の CSS をコピーして同梱 | 生成物と依存の二重管理になる |
| 記事側で `**` の前後に空白を入れる・`<strong>` を使う | 書き手が規則を覚える必要があり、見落としが再発する。空白は日本語の組版として不自然 |
| `~~`（取り消し線）にも対応する `remark-cjk-friendly-gfm-strikethrough` も追加 | 記事で取り消し線を使っていないため、現時点では追加しない |

## 影響

- rehype-katex が katex 0.17 以降に対応した版を出したら、トップレベルの katex と同時に更新する（単独で上げるとユニットテストが失敗する）。
- Mermaid は内部で別の katex（0.18 系）を持つが、図の中で数式を使っていないため影響はない。図で数式を使う場合は別途検討する。
- `content:check` の構文検証（`validate.mjs`）は強調を解釈しないため、remark-cjk-friendly は入れていない。
