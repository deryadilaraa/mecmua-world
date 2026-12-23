# Mecmûa Catalogue · v1

A standalone, dependency-free static dashboard at `dist/catalogue/`, compatible with the existing GitHub Pages deployment. The existing Library, Collection, Magazine and other website paths remain untouched.

## Use now

Open the dashboard. The default local workspace stores object metadata, original file attachments and resized JPEG previews in IndexedDB on your browser. You can create collections, upload files in batches, edit records, search, arrange objects, publish to your **local** showcase, export an HTML showcase, add Stripe Payment Links, download originals and export CSV or a complete JSON backup. Export backups regularly: clearing browser storage or changing site origin loses local access. Local mode is **not authenticated** and should not be used on shared devices for sensitive files.

## Enable cloud accounts

1. Create a Supabase project (separate project recommended; no existing data is modified by this migration).
2. In SQL Editor, run `supabase/catalogue.sql` once. The transaction creates owner-only collections and records, an automatically maintained public metadata projection, private originals and a separate preview bucket. Do not disable RLS or add permissive storage policies.
3. Enable email-link authentication in Supabase; configure Site URL and allowed redirect URL to your exact deployed Catalogue URL. Disable open account creation during the founder-only pilot if preferred. Configure production email delivery and rate limits before opening signups.
4. In the Catalogue's Settings, enter the Supabase project URL and **publishable or legacy anon** key, then send the sign-in link.
5. For public share links, also place the same **client-safe** project URL and publishable/anon key in `dist/catalogue/config.js` and deploy. Never expose a service-role key, secret key or Stripe secret in the repository.
6. Verify two distinct accounts before onboarding others: each can upload/read/edit/delete only its own records, collections and originals; a signed-out browser can only read the published showcase projection and corresponding separate previews. Revoke publication and confirm new anonymous reads fail. Existing preview signed URLs can remain valid until expiry (one hour).

### Local and cloud

Local data is not automatically transferred into an account. Export a backup before using cloud. Local backups can be imported in local mode, with duplicate IDs skipped. Cloud backup can export metadata and files. Cloud import/migration UI and automated sync are deferred; re-upload your pilot records or build an explicit migration when required. Cloud mode requires network access and imports Supabase JS from jsDelivr only when configured.

## Commerce

Create each product price and Payment Link in the Stripe dashboard. Copy the `https://buy.stripe.com/…` link into its item record, set its price/currency, publish when ready. The showcase links to Stripe-hosted checkout. This release intentionally does not process card information, automatically fulfil digital downloads, track paid orders, distribute vendor payouts, or manage subscriptions. Verify link/price/currency in Stripe; test links do not take real payment. The original attachment is not delivered to purchasers. Use Stripe Connect for the later marketplace and Stripe Billing for future SaaS plans, after business onboarding and verified webhook integration.

## Next milestone

Founder pilot: create your own catalogue across Sacred Art, Tarot & Oracle, Design & Objects, and Editorial & Research. Validate metadata, publishing, and commercial use. Then configure Supabase and test isolation/public visibility before opening access.

## Local development

Serve the existing site via `python3 -m http.server 8000 --directory dist` and open `http://localhost:8000/catalogue/` (localhost is needed for secure browser features). No build step.
