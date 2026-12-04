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

## Application architecture
- Keep navigation and Cloud session ownership in the shared root shell; pages remain separate TanStack routes so refresh and links resolve consistently.
- The welcome and auth routes hide shared navigation while preserving shell-owned sessions; welcome entry opens /auth and does not perform biometric authentication.
- The signed-out auth screen is the deferred Halisi selfie entry, not an OAuth chooser; never turn an unverified selfie into a Cloud session.
- Create private profiles automatically on signup; store agricultural identity fields under owner-only policies and require explicit consent before profile submission.
- Render the welcome brand and biometric button as independent interface elements above a decorative agricultural background; use viewport-aware layout rather than stretching a screenshot to preserve proportions in every orientation.
- Store farm records in Cloud with owner-only policies; public pages offer inline account access rather than redirecting visitors.
- Welcome notifications read only the signed-in owner’s dated, unfinished farm reminders; dismissing a notification never completes a task or implies a recurring care schedule.
- Treat financing estimates as principal-only budget calculations, never lending eligibility decisions; partner integrations require explicit credentials and terms.
- Keep Halisi preparation in authenticated server functions with strict internal contracts; undocumented provider calls stay blocked even when credentials exist to prevent unsafe biometric or financial submissions.
