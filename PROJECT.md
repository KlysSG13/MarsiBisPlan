**English** | [Русский](PROJECT_RU.md)

# MarsiBisPlan — commercial space planner

**Version:** 1.0 · November 2026 · one self-contained file `MarsiBisPlan.html` (no server, no dependencies)

## What it is

A web service for evidence-based planning of **exhibition booths, retail and business premises, and commercial compositions**. The service decomposes a site into zones, computes their priorities, selects the optimal sequence of sales techniques, checks zone compatibility and validates the plan on a virtual visitor flow — before any money is spent on the real site.

## Project goals

1. **User goal:** help the site owner/marketer answer four questions — what the site consists of and what matters more; how a visitor arrives at a purchase; which zones are compatible and fit the budget; what the real flow will show.
2. **Commercial goal:** freemium monetization (Free → one-time access → Pro → Business) with the increase in flow-to-deal conversion as the main value created (~200,000 ₽ per exhibition under conservative assumptions).
3. **Scientific goal:** the mathematical core is strictly deterministic (no neural networks or "black boxes") — all results are reproducible; the calibration of technique strength relies on published meta-analyses from the psychology of influence (Cialdini).
4. **Ethical goal:** "nudging, not manipulation" — a ban on artificial scarcity, transparency, respect for the visitor's resistance, 152-FZ (the Russian personal data law).

## Scientific foundation

A synthesis of two models (the formulas are cut out of the interface and protected as the product's core):

- **The MARSI (МАРСИ) method** — decomposition: site → atomic zones, each assessed with 8 questions (t, m, f, e, y, g, h, r) on a 0–1 scale; the zone weight W is computed and the root zone ★ (the valence zone) is identified. Iterative loop: implement an improvement → mark it with feedback → the weights are recalculated.
- **Markov model of the sales funnel** — the visitor's state on a "cold → hot" scale (−1…+1), the TOFU → MOFU → BOFU stages, techniques with stochastic effects and costs, the optimal policy π* found by dynamic programming; the angles φ are the deviation of a step from the goal.
- **The "glue" Φjk** — pairwise zone compatibility: synergy / conflict / prohibition (−∞); the composer assembles the best set of zones within the budget.
- **Simulation check** — 10,000 virtual visitors of the audience profile; the π* policy is compared with three baselines (B1 random, B2 typical order, B3 greedy), hypotheses H1–H3, confidence intervals (bootstrap), sensitivity analysis.

## Features

| Section | Capabilities |
|---|---|
| Getting started | One-click demo, 6-step quick start, project manager (snapshots of all tabs), plan status |
| How it works | The methodology in plain language, FAQ, glossary of ~70 terms and coefficients with search |
| 1. Site | 4 site types (booth/retail/services/composition), 7 audience profiles, budget, margin, horizon; **goal in words → deterministic preset** (deals/leads/awareness/average check) |
| 2. Zones | 📋 zone questionnaire (7 questions with anchors + "Don't know" → the average and lower confidence), weights W, root zone ★, zone links, "where to get the numbers" guidelines |
| 3. Techniques | 10 techniques with effects and costs (calibrated on Cialdini), stage thresholds, editable matrices |
| 4. Strategy | Optimal policy π*, first-technique assessment, "cold → hot" trajectory with angles φ, stage automaton, engine self-check (reference example) |
| 5. Composition | Compatibility matrix Φjk, the optimal set of zones within the budget |
| 6. Validation | Simulation on a virtual flow (Web Worker), comparison with B1/B2/B3, hypotheses H1–H3, sensitivity |
| 7. Plan | Ready protocol: zone priorities, sequence of techniques, composition, expected KPIs, ethical checklist; print to PDF |
| Plans | Free / "Ready plan" 990 ₽ / Pro 690 ₽/month (5,900 ₽/year) / Business 4,900 ₽/month (39,900 ₽/year); offline activation by code |
| Documents | Templates of the public offer, personal data policy and refund rules (the seller is self-employed) |
| Reference | ~70 interactive terms: underlined words across the site open explanatory cards |

**Freemium limits:** Free — 1 project, 2 audience profiles, 500 visitors in the simulation, a watermark on print; paid — no limits (10/50 projects).

## Monetization and payments

- **Seller:** self-employed under NPD (4% for individuals / 6% for legal entities, the 2.4 million ₽/year limit — the base scenario fits).
- **Payments:** Robokassa, the "Basic" plan for the self-employed (cards 3.9%, SBP 2.7%, Pay 3.9% → 3.6% weighted average); 422-FZ receipts automatically and free of charge via "Robocheki SMZ"; recurring charges for subscriptions.
- **Serverless access:** Robokassa payment links + a pool of 76 activation codes (SHA-256 verification in the browser); the issuing procedure is in the owner's file.
- **Financial model** (base scenario): break-even from month 8, year-1 revenue ≈ 491 thousand ₽, profit over 24 months ≈ +1.24 million ₽, cash need ≈ −96 thousand ₽.

## Technologies

- One HTML file (190 KB): HTML + CSS + plain JavaScript, no dependencies or build step; works offline.
- Deterministic core: backward pass of dynamic programming, logarithmic normalization, a generator seed for reproducible simulations.
- Data — localStorage only + JSON export/import; simulation in a background Web Worker with a synchronous fallback mode.
- Engine self-check: reproduces a reference numerical example (7/7 checks) right in the browser.

## Project files

| File | Purpose |
|---|---|
| `MarsiBisPlan.html` | The site itself (the product) |
| `MarsiBisPlan_finmodel.xlsx` | Live financial model: parameters, 24-month forecast, 3 scenarios, sensitivity, break-even, unit economics |
| `MarsiBisPlan_sales_launch.xlsx` | Owner's private file: launch checklist (12 steps), activation code pool, payment link instructions |

## Status and next steps

**Done:** the engine (verified by an automated test), the UI, freemium mechanics with activation, documents, the financial model, an interface and spelling audit.

**Now (November 2026):** the product is not in production — the commercial launch is postponed: a domain, HTTPS hosting and acquiring require recurring expenses, and there is currently no budget for them. The code is ready and waits only for the checklist below; the demo lives on GitHub Pages for free.

**Before sales (per the checklist, ~1–2 weeks):** self-employed status in "My Tax" → domain and HTTPS hosting → connecting Robokassa (5 payment links into the `MBP_COMMERCE` config) → filling in the details in "Documents" → RKN notification → Yandex.Metrica (`YM_ID`) → test purchase → start of acquisition (partnerships with exhibition operators). After the first cohort — plug the actual conversion and churn into the financial model.
