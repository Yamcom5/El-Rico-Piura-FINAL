# AGENTS.md

## Project Context

This project is a restaurant e-commerce / online ordering system for El Rico Piura.

The app uses **Next.js App Router** and is organized around customer ordering, authentication, admin operations, internal APIs, API documentation, Supabase data access, and reusable UI components.

Before making changes, inspect the actual files and follow the current conventions of the project. Prefer focused changes over broad rewrites, especially around cart, checkout, orders, auth, and admin APIs.



## Real Project Zones

Important folders and responsibilities:

* `app/(auth)/`: visible authentication pages such as login, sign-up, forgot password, auth error, and sign-up success.
* `app/(shop)/`: customer-facing shop flow, cart, checkout, product detail, orders, order details, order success, and profile pages.
* `app/admin/`: protected admin dashboard and management views.
* `app/api/`: internal API routes for checkout, admin CRUD, admin order status changes, and auth helpers.
* `app/api-docs/`: Swagger/OpenAPI documentation pages and JSON specs.
* `app/auth/`: non-visual auth routes for callback, session, and sign-in.
* `app/menu/`: commercial dynamic menu view using the shared customer header/footer.
* `components/`: reusable UI, shop, menu, auth, header, footer, and admin components.
* `hooks/`: frontend hooks such as `use-user` and mobile/toast helpers.
* `lib/`: business logic, Supabase clients, cart context, product queries, order queries, emails, events, security, and admin data helpers.
* `app/globals.css`: active global style file imported by `app/layout.tsx`.
* `styles/globals.css`: appears legacy; do not use without confirming it is imported.
* `supabase/`: database-related files and migrations.
* `public/`: static assets.

## Main Routes

Customer and public routes:

* `/`: home / landing.
* `/menu`: dynamic commercial menu.
* `/shop`: original shop view.
* `/product/[id]`: product detail and add-to-cart flow.
* `/cart`: cart review.
* `/checkout`: checkout and order creation.
* `/order-success/[id]`: post-checkout confirmation.
* `/orders`: customer order history.
* `/order-details/[id]`: customer order detail and tracking.
* `/profile`: customer profile data.
* `/profile/addresses`: customer delivery addresses.
* `/profile/password`: customer password change.

Authentication routes:

* `/login`
* `/sign-up`
* `/forgot-password`
* `/sign-up-success`
* `/error`

Admin routes:

* `/admin`
* `/admin/products`
* `/admin/categories`
* `/admin/extras`
* `/admin/discounts`
* `/admin/orders`
* `/admin/orders/[id]`
* `/admin/customers`
* `/admin/reports`

Documentation:

* `/api-docs`
* `/api-docs/client`
* `/api-docs/admin`
* `/api-docs/security`

Critical API routes:

* `/api/checkout`
* `/api/admin/*`
* `/auth/callback`
* `/auth/session`
* `/auth/sign-in`

## Sensitive Files

Do not modify these files during visual-only tasks unless explicitly requested and justified:

* `lib/cart-context.tsx`: cart state, localStorage persistence, `cartKey`, quantities, and total calculation.
* `lib/products.ts`: catalog loading, discounts, product/category extras, availability, and product detail data.
* `lib/orders.ts`: customer order loading scoped by `user_id`.
* `lib/order-emails.ts`: Resend order email generation and delivery.
* `lib/order-events.ts`: audit events and user notifications.
* `lib/supabase/*`: Supabase clients, config, server/client/admin helpers.
* `lib/auth-context.tsx`: auth context used by customer layouts.
* `hooks/use-user.ts`: session and user resolution.
* `app/api/checkout/route.ts`: checkout validation, RPC payload, order creation, order email trigger.
* `app/api/admin/orders/[id]/route.ts`: order status update, admin validation, audit event, notification, email trigger.
* APIs inside `app/api/*`: admin CRUD, auth, checkout, docs JSON, and all API contracts.
* `components/auth/auth-captcha.tsx`: Cloudflare Turnstile captcha behavior.

Also avoid changing payment, billing/facturacion, QR ordering, multitenant, Supabase, authentication, checkout, order creation, or cart behavior for visual reasons.

## Real Order States

The current real order states are:

* `pending`
* `confirmed`
* `preparing`
* `in_transit`
* `delivered`
* `cancelled`

Do not invent new order states. If a UI needs labels, map these existing values to readable labels. If a new state is requested, first confirm whether the backend/database already supports it.

## Critical Safety Rules

When the task is visual:

* Preserve existing routes.
* Preserve existing props.
* Preserve existing API calls.
* Preserve existing payload shapes.
* Preserve existing hooks.
* Preserve existing Supabase queries and mutations.
* Preserve existing validation.
* Preserve existing state behavior.
* Preserve cart calculations and `CartProvider`.
* Preserve checkout payloads and order creation.
* Preserve admin status transitions and email triggers.

Do not add dependencies unless the user explicitly approves and the need is justified.

## Frontend Rules

* Reuse existing components before creating new ones.
* Keep the current project structure.
* Keep UI responsive and mobile-first.
* Improve spacing, hierarchy, typography, color, loading states, error states, empty states, and action clarity.
* Avoid generic AI-looking interfaces.
* Make customer ordering fast and clear.
* Make admin screens operational, readable, and sober.
* Prefer visual composition changes over business-logic changes.

## Restaurant UX Priorities

For customer-facing screens, prioritize:

1. Menu browsing.
2. Categories.
3. Product cards.
4. Product detail or product sheet.
5. Combos/extras.
6. Cart.
7. Checkout.
8. Confirmation.
9. Order status.
10. Profile and saved addresses.

The customer must always understand:

* What they are ordering.
* What options/extras are selected.
* What is in the cart.
* How much it costs.
* What action comes next.
* What the current order status is.

## Admin UX Priorities

For admin-facing screens, prioritize:

1. Operational clarity.
2. Readable order states.
3. Fast actions.
4. Clear tables or cards.
5. Good status badges.
6. Simple product/category/extra/discount management.
7. Fast scanning on desktop and usable fallback on mobile.

Avoid decorative UI that makes kitchen, cashier, or admin work slower.

## Recommended Redesign Phases

Redesigns should be done by phase, with validation after each meaningful phase:

1. Base visual system: `app/globals.css`, header/footer, shared layout classes.
2. Menu and product cards: `/menu`, shop cards, product customizer.
3. Cart and checkout: `/cart`, `/checkout`.
4. Post-purchase: `/order-success/[id]`, `/orders`, `/order-details/[id]`.
5. Admin orders: `/admin/orders`, `/admin/orders/[id]`.
6. Customer profile: `/profile`, `/profile/addresses`, `/profile/password`.
7. Auth: `/login`, `/sign-up`, `/forgot-password`, `/sign-up-success`, `/error`.
8. Admin general: dashboard, products, categories, extras, discounts, customers, reports, shared admin components.
9. Final QA: responsive, critical flow tests, typecheck, build.

## Validation

When applicable after code changes, run:

* `npm run typecheck`
* `npm run build`

If the project uses pnpm/corepack in the current environment, use the equivalent project command, such as:

* `corepack pnpm run typecheck`
* `corepack pnpm run build`

Manual checks for visual phases:

* `/menu` category switching, product cards, extras, add to cart.
* `/cart` quantity updates and totals.
* `/checkout` address, delivery type, payment method, order creation.
* `/orders` and `/order-details/[id]` with multiple statuses.
* `/profile/addresses` create/edit/delete/default.
* Auth login/sign-up/reset.
* `/admin/orders/[id]` status update.
* Admin CRUD pages.

## Done Criteria

A frontend change is complete only when:

* The UI is visibly improved.
* Mobile layout works correctly.
* Main actions remain visible.
* Cart and checkout still work.
* Existing data flow is preserved.
* No critical business logic was changed accidentally.
* The change is consistent with `DESIGN.md`.
* Typecheck/build pass when code was changed and validation is applicable.
