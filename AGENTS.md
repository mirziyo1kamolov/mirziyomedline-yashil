<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Admin access uses Cloud auth plus the `admin` row in `user_roles`; server functions run as the signed-in user and RLS enforces admin-only writes, so localhost works with only the publishable keys in `.env` (no service key, no redirect to a hosted URL).
- Public form submissions insert leads through the publishable client under a narrow insert policy; private settings are read only via security-definer functions.
- Public videos derive directly from root loader content, and admin content writes invalidate that loader so saved media appears without stale global state.
- Private media upload slots and read links are separate operations because read links can only be generated after the upload exists.
- Content initialization markers distinguish never-managed categories from deliberately empty categories, so deleting the last item does not restore defaults.
- Telegram incoming private messages use a secret-verified webhook and update-ID deduplication; inbox and reply functions require the admin role and never expose connector credentials.
- Resolve built-in clinic image filenames and legacy saved storage URLs through the shared CDN asset map using the canonical published asset origin; this keeps public/admin photos consistent and portable to Vercel without rewriting user content or depending on the source host.
