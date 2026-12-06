# Runmeter

A BYOK AI workbench: see what a prompt will cost before you send it.

[![CI](https://github.com/AbdulShajeed/runmeter/actions/workflows/ci.yml/badge.svg)](https://github.com/AbdulShajeed/runmeter/actions/workflows/ci.yml)

## The problem

- **Prices are per million tokens**, but prompts are written in words.
- **Replies cost more than prompts.** Output tokens are priced several times higher than input tokens.
- **Small jobs run on big models.** Fixing a typo does not need the most expensive model.

## What it does

- Landing page explaining the idea
- `/estimate`: paste a prompt, pick a provider, model and expected reply length, and see prompt tokens, input cost, reply cost and the total, live
- A dated price list of OpenAI, Anthropic and Google models (light, balanced and strong tiers) with a link to each provider's pricing page
- A token estimator that runs in the browser (a simple heuristic, not an exact tokenizer)
- A routing rule: short, simple prompts with short replies default to the provider's light model, and Runmeter suggests a cheaper model when you pick a stronger one for a light task
- Unit tests for the token estimator, the cost calculator and the routing rule

Nothing is uploaded. There is no server, no account and no API key yet.

## How the estimate works

Tokens are estimated, not counted exactly. See `src/lib/tokens/count.ts` for the rules: about one token per 4 letters of a word, one per 3 digits, one per punctuation mark, one per CJK character and one per line break. Expect roughly 15 to 25 percent error, and different models tokenize differently.

Cost is `tokens / 1,000,000 * price per million`, calculated separately for the prompt and the reply (`src/lib/cost/calculate.ts`).

A task counts as light when the prompt is at most 600 estimated tokens, the expected reply is at most 400 tokens, there is no code block and the prompt does not contain words like "debug", "refactor" or "step by step" (`src/lib/routing/route.ts`).

## Prices

Prices live in `src/lib/pricing/models.ts` with the date they were checked (`PRICES_CHECKED_ON`) and the official page each came from. Providers change prices often, so update the numbers and the date together.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Generate Next route types, then run `tsc` |
| `npm test` | Run the Vitest unit tests |
| `npm run build` | Production build |

CI runs install, lint, typecheck, test and build on every push to `main` and on pull requests.

## Roadmap

- [x] Scaffold, landing page and price list
- [x] Token estimator, cost calculator and routing rule, with tests
- [x] Live estimate page
- [ ] Bring your own key: send the prompt to a model
- [ ] Run log with model, tokens and cost, plus a usage history page
- [ ] Sign-in and server-side key storage

## Stack

Next.js 16, React 19, Tailwind CSS 4, TypeScript, Vitest.
