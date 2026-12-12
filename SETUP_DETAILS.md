# MindGraph — Setup & Architecture Details

## 1. Local Servers
- **Frontend (Vite + React):** `http://localhost:5173/` (Admin: `http://localhost:5173/admin`)
  - Start: `npm run dev`
  - Proxies all `/api/*` requests to `http://localhost:5175` (configured in `vite.config.ts`).
- **Backend (Express API):** `http://localhost:5175`
  - Start: `node server/driveServer.mjs`
  - Mounts Google Drive OAuth/sync routes and Knowledge Graph routes (`server/graphRoutes.mjs`).

## 2. Supabase Configuration
- **Project URL:** `https://ruorkgkwwsqsdazpbyxs.supabase.co`
- **SQL Editor:** `https://supabase.com/dashboard/project/ruorkgkwwsqsdazpbyxs/sql/new`
- **Environment Variables (`.env`, gitignored):**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - Optional server-side AI keys: `GEMINI_API_KEY` or `OPENAI_API_KEY`
- **Combined SQL Schema:** `supabase_all_in_one.sql` (also split across `supabase_schema.sql`, `supabase_drive_schema.sql`, and `supabase_graph_schema.sql`).
  - Tables with per-user Row-Level Security (`auth.uid() = user_id`):
    - `git_projects`, `user_secrets`
    - `google_drive_tokens` (server-only via `SUPABASE_SERVICE_ROLE_KEY`), `google_drive_config`, `drive_files`
    - `knowledge_items` (with `(user_id, source, external_id)` deduplication index), `graph_nodes`, `graph_edges`

## 3. Individual Accounts, Key Vault & Google Drive Isolation
- **Login System (`src/AuthGate.tsx` & `mindgraph_black_galaxy_theme.tsx`):**
  - Each user signs into their own Supabase account.
  - Sidebar includes **Sign Out / Switch Account**, which resets local state before loading the next account's data.
- **Secret Key Vault (`src/DeveloperHub.tsx`):**
  - Stores per-account keys in `public.user_secrets` by special use:
    - `github` → `GITHUB_PAT`
    - `gemini` → `GEMINI_API_KEY`
    - `openai` → `OPENAI_API_KEY`
    - `google_drive` → `GOOGLE_DRIVE_KEY`
    - `other` → `CUSTOM_API_KEY`
- **Google Drive (`src/GoogleDriveSection.tsx` & `server/driveServer.mjs`):**
  - Listens to `supabase.auth.onAuthStateChange` to clear and reload Drive status/files whenever the signed-in account changes.
  - Uses `prompt=select_account consent` on OAuth so users can pick or switch Google accounts cleanly.

## 4. Knowledge Graph & API Endpoints (`server/graphRoutes.mjs`)
- `POST /api/graph/ingest` — Deduplicates Drive/GitHub imports by `(user_id, source, external_id)` and auto-wires up to 3 related nodes.
- `POST /api/graph/ask` — GraphRAG endpoint for **Ask MindGraph**; traverses 1–2 hops of connected nodes and calls Gemini or OpenAI using the user's server-side / `user_secrets` key (with local GraphRAG fallback).
- `GET /api/graph/bridges` — Scans for unlinked nodes sharing keywords; surfaced via **Find Bridges** in the Galaxy Mesh toolbar.
- `GET /api/graph/query` — Authenticated read-only search across `knowledge_items`, `graph_nodes`, and `graph_edges`.
- Client-side Supabase sync helper: `src/graphSync.ts`.

## 5. UI Updates
- `src/LandingPage.tsx`: Updated `AISHA` and `GAURAV` 3D cards to match the `#120f17` / `#060608` monochrome obsidian `PatternWaves` theme.
- `src/NeonGlyphs.tsx` & `src/NeonGlyphs.css`: Added WebGL2 `NeonGlyphs` 3D backdrop inside `GalaxyMeshPage` (`mindgraph_black_galaxy_theme.tsx`).
- `mindgraph_black_galaxy_theme.tsx`: Removed the center purple black hole and infall particles from the `deep-galaxy` background.

## 6. Git Remotes
- `origin`: `https://github.com/akriti131206/MindGraph.git` — `main` pushed at commit `3ffd1c9`.
- `gaurav`: `https://github.com/GAURAV0080dev/MindGraph.git` — needs a refreshed GitHub PAT before pushing:
  ```bash
  git -C /home/skannu97097/MindGraph remote set-url gaurav https://<NEW_TOKEN>@github.com/GAURAV0080dev/MindGraph.git
  git -C /home/skannu97097/MindGraph push gaurav main
  ```
