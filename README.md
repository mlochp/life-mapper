# Life Mapper (prototype v2)

Static site (HTML, CSS, JS). No build step for GitHub Pages.

## Test
- **GitHub Pages:** upload this folder, Settings > Pages > `main` / root, open `https://<user>.github.io/<repo>/`.
- **Locally:** `python3 -m http.server` then http://localhost:8000. Double-clicking `index.html` also works because `js/data.js` is a fallback copy of `data/*.json`; run `python3 tools/build_data.py` after editing any JSON.
- **Login link:** edit `LOGIN_REDIRECT` in `js/config.js` (any relative path in the repo). Login is a mock: any non-empty username and password works.

## What to try
1. Dashboard > switch **Profile** (Marina, Jordan, Pelhart, Mya) and **View as** (individual, parent, school, employer, government). Panels and private fields change per audience.
2. Dashboard > edit **Life context** (money pressure, hours, adjustments). Capacity and fit change; skill scores do not.
3. Skill tree page > click nodes to see supporting evidence. Add evidence from `samples/` (transcript CSV, certificate JSON, Open Badge-style JSON, or plain text) and watch skills and roles unlock.
4. Paths > compare two roles: the skills and education you already have for each role (with the evidence behind them), what you still need, supports for your situation, and AI outlook with pivots. No hypothetical stories or timelines are shown.

## Data (edit these)
- `data/skill_tree.json` skills and careers (your role_paths tree, plus 3 skills and 3 movement roles).
- `data/role_paths.json` detailed path per career (your file, plus 3 roles).
- `data/role_meta.json` AI exposure notes, role demands, adjustment text, keyword-to-skill rules.
- `data/profiles.json` sample people, evidence and context. Each person has one starting skill (`root`); an optional `flow` adds a second starting node that follows from it.

## How it works
- Evidence weights: transcript or certificate 1.0, digital achievement 0.85, reference 0.7, unverified or self-declared 0.4. Several pieces combine. A skill counts at 0.3 or more; 0.8 or more is "strong".
- Role readiness = average strength of the skills it needs. A role unlocks when all are present.
- Life context only changes capacity, supports and timelines. It never lowers a skill.
- AI exposure scores are illustrative judgements, not forecasts.

## Before real use
Imports are keyword-mapped and unverified: there is no issuer check yet. Data stays in the browser (localStorage). Real users, especially children, need consent, a backend, and privacy and disability-data protections.

## Legal pages (drafts)
`privacy.html` and `terms.html` are public pages linked from every footer. They are drafts for legal review: complete the highlighted `[brackets]` and make sure each statement matches what the live service really does.
