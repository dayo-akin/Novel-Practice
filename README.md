# Practice Question Generator

Paste educational content, click **Generate Questions**, and get five multiple-choice
practice questions — instantly, entirely in your browser.

**No API keys. No accounts. No payment. No database. Nothing to install.**

## Live demo

> **URL:** _(add your Netlify/Vercel URL here after deploying — see Deploying below)_
>
> Tip: append `?demo=1` to the URL to auto-load the sample content and generate
> questions in one click — the fastest possible reviewer experience.

## What it does

1. You paste study material (lecture notes, an outline section, a textbook excerpt).
2. Click **Generate Questions** (or **Sample Content** to pre-load a legal-education
   passage on contract consideration).
3. The app builds **5 multiple-choice questions**, each with:
   - the question,
   - four answer choices (A–D),
   - the correct answer clearly marked,
   - an explanation grounded in the source text.

![Home screen](screenshots/01-home.png)

![Generated questions](screenshots/02-generated-questions.png)

## How it works (no AI APIs)

Question generation is **pure client-side logic** in [`src/generator.js`](src/generator.js) —
your content never leaves the browser:

- The passage is split into sentences and analyzed for its most informative terms
  (frequency + length heuristics, stopword filtering, legal-abbreviation-aware
  sentence splitting so "Hamer v. Sidway" survives intact).
- Three question types are built in rotation:
  1. **Fill in the blank** — a key term is removed; distractors are drawn from
     elsewhere in the passage.
  2. **Identify the accurate statement** — one real sentence vs. three altered
     versions (key-term swaps or negation flips).
  3. **Complete the definition** — for sentences shaped like "X is / means / requires Y".
- Output is deterministic for the same input (seeded PRNG), so the demo is
  repeatable and reliable.

This is a deliberate MVP trade-off: the goal is to demonstrate the **product
workflow** (paste → generate → review structured questions) with maximum
reliability and zero setup, not to compete with LLM-quality item writing.

## Example (real output from the sample content)

**Input (excerpt):** *"Consideration is the bargained-for exchange of value that makes
a promise legally enforceable. Under the bargain theory, a promise is supported by
consideration when the promisor seeks something in exchange…"*

**Generated question:**

> **According to the material, Consideration is…**
>
> - A. supported by consideration when the promisor seeks something in exchange…
> - **B. the bargained-for exchange of value that makes a promise legally enforceable ✓**
> - C. unenforceable because nothing is sought or given in return
> - D. not valid consideration because an act already performed cannot be bargained for…
>
> **Explanation:** The source material defines it directly: "Consideration is the
> bargained-for exchange of value that makes a promise legally enforceable."

## Run locally

Requires Node 18+.

```
npm install
npm run dev
```

Open http://localhost:5173.

## Deploying

The production build is a fully static site — any static host works.

**Netlify (drag-and-drop, ~2 minutes):**

1. `npm run build` (outputs to `dist/`)
2. Log in at https://app.netlify.com → **Sites** → drag the `dist` folder onto the page.
3. Netlify gives you a public URL immediately.

**Netlify / Vercel (from this GitHub repo):** import the repo; both auto-detect Vite
(`netlify.toml` is included: build `npm run build`, publish `dist`).

## Project structure

```
index.html            entry page
src/main.jsx          React bootstrap
src/App.jsx           UI: textarea, buttons, results
src/generator.js      the question-generation engine (no network calls)
src/index.css         styling
screenshots/          example screenshots
```

## Known limitations (deliberate scope cuts)

- Question quality is heuristic, not LLM-grade — distractors are drawn from the
  passage itself and occasionally read awkwardly.
- English-only sentence handling; works best on expository prose of 6+ sentences.
- No persistence, no learner tracking, no export — this MVP demonstrates the
  core generate-and-review loop only.
