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

## Sign-in structure

- Sign-in lives on the public `/auth` route; the header affordance (`src/components/auth/auth-account.tsx`) is rendered from the session and must always offer sign-out.
- Auth helpers (session, profile, sign-out, return-path) stay in `src/lib/auth.ts`; provider sign-in calls go through the generated `lovable` module, never a hand-rolled OAuth flow.
- The Discord invite link lives in `src/lib/discord.ts` so it can be swapped without touching components.

## Feature icons

- Keep decorative feature-icon animations in global CSS and disable them under prefers-reduced-motion so the icons remain SSR-safe and accessible.
- Feature illustrations use individual CDN asset pointers and fixed-size object-contain frames to keep the grid stable while artwork loads or animates.

## Server directory

- Keep directory selection in the server-only directory helper and apply the same metadata-based filter to default listings and searches, so unrelated results cannot bypass selection.
- Merge and deduplicate topic searches before enriching invites, with bounded lookup concurrency to avoid flooding Discord.

