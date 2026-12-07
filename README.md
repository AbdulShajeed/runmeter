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
- `/settings`: add and remove your own API key for OpenAI, Anthropic and Google. Keys are checked for the right format and shown masked
- `/chat`: type a prompt, pick a model, see the cost estimate first, then send. The reply streams in and the real token usage and cost are shown under it
- `/history`: every send is saved in your browser (model, tokens, cost) with totals for this month and all time, and a per-model breakdown
- Unit tests for the token estimator, the cost calculator, the routing rule, key storage, request validation, real-usage cost and the run log

There is no account and no database.

## Bring your own key

Runmeter has no API key of its own. You add yours on `/settings`.

- **Keys live in your browser only** (`localStorage`, one per provider). They are shown masked (first 4 and last 4 characters) and Remove deletes them. Clearing browser data also removes them.
- **The format check** (`src/lib/keys/format.ts`) catches typos and a key pasted under the wrong provider. It cannot tell whether a key is valid or has credit; the provider decides that on the first send.
- **When you press Send**, the browser calls `POST /api/send` with the key in the `x-runmeter-key` header. The route builds the model with that key for this one request (Vercel AI SDK), streams the reply back and forgets the key. It is never read from the environment, written to disk, put in a database or logged, and if a provider error echoes it, the key is replaced with `[key]` before the message reaches the browser.
- The request body is validated with zod (`src/lib/ai/schema.ts`): a known model, a non-empty prompt of at most 100,000 characters and an optional reply limit (1 to 8192 tokens, default 1024).
- Your prompt does pass through the Runmeter server on its way to the provider. Run it yourself if you do not want to trust a hosted copy.

## Chat and real usage

Before sending, `/chat` shows the estimated cost from the token estimator. After the reply, the provider's own token counts replace the estimate: `/api/send` ends the stream with a `usage` event, and the cost is calculated from it (`src/lib/cost/actual.ts`). If a provider reports no usage, Runmeter falls back to its estimate and marks the numbers as estimated.

The stream is newline-delimited JSON (`src/lib/ai/events.ts`): `text` events, then one `usage` event, or an `error` event.

## History

Every send is saved to the browser's run log (`src/lib/runlog/`): time, model, input and output tokens, cost, whether the numbers were estimated and the prompt length. The prompt and the reply are not saved. The log keeps the latest 500 sends, and failed sends are counted but cost nothing. `/history` shows totals and a per-model table, and can clear the log.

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
- [x] Bring your own key: settings page, `/api/send` and a chat page
- [x] Run log with model, tokens and cost, plus a usage history page
- [ ] Sign-in and server-side key storage

## Stack

Next.js 16, React 19, Tailwind CSS 4, TypeScript, Vercel AI SDK, zod, Vitest.
