# AGENTS.md — Max Jewels Production Contract

## Ownership & Client
- **Owner:** Boraine Tech (Pty) Ltd (Kimberley, South Africa)
- **Client:** Max Jewels
- **Product:** Dark luxury jewelry storefront, Yoco Online Payments checkout, Meta Commerce feed, and authenticated admin/catalog engine.

## Scope & Boundaries
- **Allowed edit paths:** `src/`, `public/`, `supabase/`, `tests/`, and `AGENTS.md` (plus root configuration files strictly required for build/tooling).
- **Secrets:** Never commit secrets, `.env`, `.env.local`, API keys, service role keys, or webhook signing secrets.
- **Database migrations:** Never mutate prior SQL migrations in place. Always add new numbered migrations under `supabase/migrations/` (e.g., `002_*.sql`).
- **Safety gate:** Ask for explicit approval before executing destructive database changes or production deployments.

## Definition of Done (Hard Gate)
1. `npx next typegen && npm exec tsc -- --noEmit && npm run lint && npm run build` all exit `0`.
2. Automated smoke checks pass for:
   - `/` (editorial hero, categories, featured pieces, shoppable social grid)
   - `/shop` (filters, search, sort)
   - `/products/[slug]` (variant selector, zoom gallery, WhatsApp deep-link, Product JSON-LD)
   - `/checkout` (cart management, ZAR totals, Yoco payment intent flow)
   - `/admin` (strictly auth-gated login screen & redirects)
   - CSV dry-run import validation (UTF-8/BOM parsing, error reporting, SKU upsert diff)
   - `naturalWidth > 0` on all rendered images via `<JewelryImage />`
3. Zero hydration mismatches or unhandled promise rejections.

## Architecture Invariants
- **Server-authoritative pricing & stock:** Never trust client-submitted totals, prices, or order statuses. Compute subtotals from `product_variants.price_cents_zar` in Postgres/server code and decrement stock atomically via `confirm_order_payment` RPC upon verified payment.
- **Yoco webhooks:** Always verify HMAC-SHA256 signatures and enforce idempotent state transitions (`pending` -> `paid` | `failed` | `refunded`).
- **POPIA consent:** GA4, Meta Pixel, and TikTok Pixel scripts and events are strictly gated behind explicit user consent.
- **Media safety:** All product and category images render through `<JewelryImage />` with fixed aspect containers (`aspect-[4/5]` or `aspect-square`), `overflow-hidden`, `object-cover`, explicit `sizes`, and `onError` fallback to `/images/placeholder-jewelry.svg`.
