# FlowBoard

A private, personal kanban board built with React, TypeScript, Vite and Supabase.

## Features

- Boards with To Do, In Progress and Archive columns
- Cards with descriptions, due dates and High, Medium or Low priority
- Overdue and due-soon highlighting
- Search, filters and sorting
- Drag and drop, plus move buttons in the card form
- Inline renaming and undo for delete, archive and restore
- JSON backup and restore
- Live updates, and a copy of opened boards kept in the browser while signed in
- Row Level Security: only a board's owner can read or change it

Public sign-up is turned off: this is a personal project, not a hosted service.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Public showcase page (`index.html`) |
| `/app/` | The app, behind sign-in and marked `noindex` (`app/index.html`) |

## Run it with your own Supabase project

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your project URL and publishable key.
3. Run the SQL files in `supabase/migrations` in filename order. On a new, empty project, run
   `delete from public.cards;` after the first file: it adds sample cards that the second file
   can't assign to a board.
4. In Supabase, create your user under Authentication, turn off new sign-ups, and add
   `http://localhost:5173/app/` to the allowed redirect URLs.
5. `npm run dev`, then open http://localhost:5173/app/

## Build and deploy

`npm run build` writes the site to `dist/`. Set `VITE_SITE_URL` to the public address first so the
canonical URL, share image address and `sitemap.xml` are generated. After deploying, add
`https://<your-site>/app/` to Supabase's allowed redirect URLs, and have your host block other sites
from framing the pages.

## Tests

Tests use Vitest and React Testing Library. Supabase is replaced by an in-memory fake
(`src/test/fakeSupabase.ts`), no `.env` file is read and network requests are blocked, so tests never
touch a real database. GitHub Actions (`.github/workflows/ci.yml`) runs lint, tests and a build on every
push to `main` and on every pull request.

## Scripts

- `npm run dev` starts the development server
- `npm run build` type-checks and builds
- `npm run lint` lints
- `npm test` runs the tests once (`npm run test:watch` reruns them as you edit)
- `npm run preview` serves the built site
