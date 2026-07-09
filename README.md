# Soulara — Wellness Blueprint Quiz 🥑

A fun, gamified multi-step health assessment form (demo) for the
[Soulara](https://soulara.com.au/) Shopify store. It collects:

- Biological sex (M/F)
- Age
- Height & weight (with metric / imperial toggles)
- Primary health goal
- Nutrient deficiencies / concerns
- Activity level

…then generates a playful, personalised "Wellness Blueprint" (estimated BMI,
calories, protein target + tailored recommendations) with a confetti finish and
a CTA back to the store.

## Why it converts

- **One question per screen** — low friction, high completion.
- **Progress bar + step counter** — users see the finish line.
- **Big tappable tiles, sliders, emoji** — feels like a game, not a form.
- **Instant micro-feedback** — encouraging hints as you slide.
- **Rewarding payoff** — a personalised result + welcome-offer hook at the end.

## Tech

- Next.js 15 (App Router) + React 19
- Framer Motion (step transitions)
- canvas-confetti (celebration)
- Zero external UI deps — all styling in `app/globals.css`

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

## Deploy to Vercel

**Option A — dashboard**
1. Push this folder to a GitHub repo.
2. Go to [vercel.com/new](https://vercel.com/new), import the repo.
3. Framework auto-detects as **Next.js** — just click **Deploy**. No env vars needed.

**Option B — CLI**
```bash
npm i -g vercel
vercel        # preview
vercel --prod # production
```

## Customise

- **Questions / options** → edit the `GOALS`, `DEFICIENCIES`, `ACTIVITY` arrays
  and the step blocks in `app/HealthQuiz.tsx`.
- **Results logic** → `computeResults()` at the bottom of the same file.
- **Brand colours** → CSS variables at the top of `app/globals.css`.
- **Capture answers** → in the `finish()` function, POST the `a` (answers)
  object to your backend / Shopify customer metafields / email tool.

> This is a demo. BMI/calorie figures are illustrative only and not medical advice.
