![RoadMap Madness — turn a topic into a path](assets/cover.png)

# RoadMap Madness

**A local learning map you can actually work through.** Import a JSON curriculum, explore its prerequisites, solve practice problems, and keep notes and progress in your browser.

Originally built as **calcGrind**, the app works with any topic that fits its small JSON format. It is useful for self-study, interview preparation, or turning a course outline into a sequence of concrete exercises. Share the curriculum as a file; each learner keeps their own progress.

## Try it locally

Requires **Node.js 22.13 or newer** and npm.

```bash
git clone https://github.com/HarshyChoc/RoadMapMadness.git
cd RoadMapMadness
npm ci
npm run dev
```

Open **http://127.0.0.1:3000**. Choose **Open sample** to explore the included data-structures map, or import [the small Python curriculum](public/roadmaps/python_basics.json). No account, database, API key, or hosted service is needed for this workflow.

1. Select a category in the graph to see its exercises and prerequisites.
2. Open a problem, work through it, and mark it solved. Add notes to retain your reasoning.
3. Complete prerequisite categories to unlock the next part of the map.
4. In the sample, choose **Save a copy** to retain your progress. Imported maps save automatically on this device.
5. Use **Export JSON** to share a curriculum or edit it in your own tools.

For an optimized local build:

```bash
npm run build
npm start
```

Both server commands bind to `127.0.0.1`. This repository has no deployment setup or GitHub Actions workflows.

## What it does

- **Prerequisite graphs:** React Flow and Dagre lay out categories, dependencies, completion counts, and locked topics.
- **Practice:** difficulty labels, hints, common mistakes, expected answer formats, and KaTeX math rendering.
- **Personal progress:** solved problems, per-problem notes, a contribution calendar, and current/best streaks.
- **Portable curricula:** JSON import/export, structural validation, unique IDs, reference checks, and cycle detection for category and problem prerequisites.
- **Optional AI builder:** a separate conversation flow that can research and generate a curriculum using your OpenAI and Gemini accounts.

![A real local session: one Python exercise completed, with the next category unlocked](assets/screenshot.png)

## Write a curriculum

The supported format is `roadmap_v1`, version `1`. The defaults fill in omitted optional arrays and descriptions. Imports are limited to **1 MiB**.

```json
{
  "format_id": "roadmap_v1",
  "format_version": 1,
  "title": "First Python Program",
  "roadmap": {
    "categories": [
      {"id": "values", "name": "Values", "prereq_category_ids": []}
    ],
    "recommended_path": ["values"]
  },
  "problems": [
    {
      "id": "minutes",
      "title": "Minutes to seconds",
      "prompt": "Given 7 minutes, calculate and print the number of seconds.",
      "category_id": "values",
      "difficulty": "Easy"
    }
  ]
}
```

See [the full Python example](public/roadmaps/python_basics.json) and [the TypeScript/Zod schema](src/lib/roadmap/schema.ts). IDs must be unique, prerequisites must exist, and prerequisite graphs must have no cycles. `roadmap.edges` is optional visual context; `prereq_category_ids` controls category unlocking. A recommended path is an optional list of unique category IDs. Problem prerequisites provide additional guidance; the UI enforces category-level locking.

To validate a file against the local API:

```bash
curl --fail-with-body http://127.0.0.1:3000/api/roadmaps/validate \
  -H 'Content-Type: application/json' \
  --data-binary @public/roadmaps/python_basics.json
```

## Optional AI generation

The **Optional AI builder** is disabled by default. Enabling it sends conversation content to OpenAI and Gemini and can incur charges on both accounts. One generation may make several model calls and use web research; even a failed attempt may incur provider charges.

```bash
cp .env.example .env.local
```

In the ignored `.env.local`, set `CG_ALLOW_AI_GENERATION=true` and supply both `OPENAI_API_KEY` and `GEMINI_API_KEY`. Restart the local server. Model overrides are documented in the example file; select models available to your accounts. Keys stay on the local server and must never use a `NEXT_PUBLIC_` prefix.

The pipeline clarifies the request, researches a topic, plans categories and practice, validates the resulting graph, and attempts bounded repairs. Requests have byte/message limits, cross-origin generation is rejected, provider calls have two-minute timeouts, and only one generation runs at a time per process. These controls do not create a multi-user authenticated service; keep it local.

The paid integrations are experimental. Offline tests cover the request boundary and failure handling; the release does **not** claim end-to-end verification against live provider accounts. Generated lessons and links need your review.

## Data and limits

- Maps, notes, chats, and progress live in this browser's **localStorage**. There is no account sync. Clearing site data, changing browser profiles, or using a different hostname/port can make that data unavailable.
- Export JSON contains the **curriculum**, not personal progress, notes, chat, or research traces. Keep important original curricula separately. A full progress backup/import is not implemented.
- The sample is a scratchpad until you save a copy. Answers are self-assessed; there is no code runner or automatic grading.
- Desktop is the most comfortable view for larger graphs. The app is a single-user local tool, without collaboration, authentication, or a cloud backend.

## Development

```bash
npm test          # Offline regression tests; provider transport is mocked
npm run lint
npm run build     # Also generates Next route types
npm run typecheck
npm audit
```

The code is organized around `src/lib/roadmap` (schema, validation, layout, progress), `src/components/roadmap` (library and graph UI), `src/lib/ai` (optional generation), and `src/app/api/roadmaps` (local API boundaries).

Contributions that improve import/export, accessibility, progress backups, and tests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Harsh Shah. Dependency licenses remain with their respective authors. See [artwork notes](assets/ARTWORK.md) for the repository graphics.
