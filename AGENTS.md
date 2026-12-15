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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All SkillSwap rules (booking, cancelling, completing, rating, creating offers) are pure functions in `src/lib/skillswap/logic.ts` that take the state and `now`; pages call them through `run()` from `src/lib/skillswap/store.tsx`. Why: one place for the rules, testable in `src/test/skillswap-logic.test.ts`.
- Wallet balances are never stored: `balanceOf` sums the member's transactions. Why: the balance must always match the ledger.
- Demo data is built in `src/lib/skillswap/seed.ts` by running the same logic functions with earlier timestamps. Why: seeded wallets, slots and bookings stay consistent.
- No backend: state lives in browser localStorage and is read in an effect, so pages render a loading state until it arrives. Why: the brief forbids a backend and login; SSR has no localStorage.
