**English** | [Русский](README_RU.md)

# MarsiBisPlan — commercial space planner

**Live demo:** [klyssg13.github.io/MarsiBisPlan](https://klyssg13.github.io/MarsiBisPlan/)

**Status:** the product is ready to use; the commercial launch (domain, HTTPS hosting, Robokassa acquiring) has not happened — these are recurring expenses, and there is currently no budget for them. The demo lives on GitHub Pages: it is free and needs no server. The sales launch checklist is in [PROJECT.md](PROJECT.md).

An evidence-based planner for **exhibition booths, retail and business premises, and commercial compositions**: it decomposes a site into zones, computes their priorities, selects the optimal sequence of sales techniques, checks zone compatibility and validates the plan on a virtual flow of 10,000 visitors — before any money is spent on the real site.

## What's inside

- **`index.html`** — the entire service as one self-contained file (~190 KB): no build step, no dependencies, no server. Open it in any browser — everything runs locally.
- **`financial_model.xlsx`** — a live financial model of monetization: freemium funnel, 24-month forecast, three scenarios, sensitivity analysis, break-even, unit economics.
- **`PROJECT.md`** — full project description: goals, scientific foundation, features, status.

## How it works (4 layers)

1. **Decomposition (the MARSI (МАРСИ) method)** — the site is cut into atomic zones; each one is assessed with 8 questions on a 0–1 scale, its weight is computed and the root zone ★ is identified — the point of maximum influence. There is a step-by-step zone questionnaire with a "Don't know" button (it honestly assigns the average and lowers the confidence of the estimate).
2. **Sales funnel (a Markov decision process)** — the visitor's state on a "cold → hot" scale (−1…+1), the TOFU → MOFU → BOFU stages, sales techniques with stochastic effects and costs; the optimal policy π* is found by dynamic programming.
3. **Composition (the "glue" Φjk)** — pairwise zone compatibility: synergy / conflict / prohibition; the composer assembles the best set of zones within the budget.
4. **Simulation check** — 10,000 virtual visitors; the π* policy is compared with random, typical and greedy ones; confidence intervals (bootstrap) and sensitivity analysis.

The core is fully deterministic — no neural networks; the calibration of technique strength relies on meta-analyses from the psychology of influence (Cialdini). A self-check of the engine on a reference numerical example is available in the browser.

## Features

- 4 site types (booth / retail / services / composition), 7 audience profiles, goal presets by keyword ("maximum deals", "lead collection", "brand awareness", "average check");
- zone questionnaire with hint scales and "where to get the numbers" guidelines;
- buyer trajectory with deviation angles from the goal, stage automaton, optimal sequence of sales techniques;
- simulation in a background Web Worker, H1–H3 hypotheses, JSON configuration export, printing the final plan to PDF;
- built-in glossary of ~70 terms: underlined words across the interface open explanatory cards;
- freemium mechanics: Free / Pro / Business tiers, activation codes with offline SHA-256 verification, legal document templates (public offer, 152-FZ, 422-FZ receipts).

## Quick start

```bash
git clone https://github.com/KlysSG13/MarsiBisPlan.git
open MarsiBisPlan/index.html   # macOS; or just open index.html in a browser
```

Regression tests (no dependencies, Node.js ≥ 18): `node tests/audit_core.js` — must end with **39 passed, 0 failed** (engine reference values, Web Worker, seeded reproducibility, Φjk adapters, −∞ persistence).

The live demo is already enabled: GitHub Pages is deployed from the `main` branch (free hosting, no server needed).

## Technologies

HTML + CSS + plain JavaScript, zero dependencies; localStorage for data; Web Crypto (SHA-256) for activation; a Web Worker for simulations; printing via CSS `@media print`.

---

Author: [KlysSG13](https://github.com/KlysSG13) · The project is commercial: payment is planned via Robokassa (the seller is self-employed under NPD), details are in `financial_model.xlsx`; there are no live sales yet — launch follows the checklist in `PROJECT.md`.
