<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Portal
- Library circulation uses authenticated server functions and transactional Postgres RPCs under `src/library/`; why: real student/staff roles and copy-level concurrency must be enforced by the database, not browser state.
- Club catalogue is /clubs and detail pages are /club/$clubId with tab search state; a single browser-persisted club store owns memberships, registrations and club conversations so a future Messages view can reuse the same conversations without duplicating them.
- Club chat channels and moderation use pure simulation helpers, with committee eligibility derived from the fictional catalogue and membership; browser checks are not real security and must be replaced with authenticated server checks before online chat is introduced.
- Discussion search embeds the query and bounded accessible fictional messages with AI Gateway on the server, ranks native-size vectors by cosine similarity, and links back to the original message; the public simulation function never reads database conversations, and must use authenticated membership checks before online chat replaces local data.
- Club message reports live in the same club store: a member reports another member's message once with a fixed reason, and the club committee reviews open reports per channel (remove or keep) without seeing reporter names; like moderation, this is a browser simulation and needs authenticated server checks before real chat.
- Club sample messages and reports are merged into saved browser state by id (restoreClubsState) instead of versioning the storage key, so joined clubs and the student's own posts survive new samples; chats are shown in time order.
- Files in one folder must differ by more than letter case (the search dialog is DiscussionSearchDialog.tsx, not DiscussionSearch.tsx); why: macOS resolves ./DiscussionSearch to discussionSearch.ts and breaks local runs.
- Student email uses the /email route with a browser-persisted fictional mailbox and pure mail helpers; no network delivery or account connection is performed so simulation cannot send real mail.
- Dashboard lives in src/portal/ (Dashboard.tsx, mock api/data) rendered by src/routes/index.tsx; why: single-page simulated portal ported from the Kestrel source.
- Browser-only reads (localStorage, location, ?sim/?now/?day) happen in useEffect; why: SSR-safe hydration.
- Coursework page is the /coursework route (course and tab in the URL); simulated state stays in localStorage; why: simulation only, no backend data needed.

- Course IDs are stable simulation identifiers; edit display codes and titles in the catalogue without changing IDs so saved favourites and course links stay connected.
- Version simulated assignment/message storage keys when replacing the course catalogue so old course content does not override the new samples.

- Browser-simulated assignment file bytes use IndexedDB; only submission metadata goes in localStorage, and download bytes are loaded before the click to retain browser download activation.
- Committee-created activities/announcements and chat replies (replyTo) live in the same browser club store; activity capacity and spot counts are derived by pure helpers in clubs.ts, and My Day merges registered activities via myEventsOn; why: one source of truth for clubs, schedule and future real backend.
