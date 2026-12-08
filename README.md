# John Peter Pelumi — Personal Brand & Business Platform

Unified personal brand, digital skills education, NeoLife product & opportunity discovery, 74 Studio creative showcase, gated resources, and private CMS/analytics platform.

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router
- **Backend API**: Express (`server.ts`) co-hosting Vite in development and static assets in production
- **Database & Auth**: Cloud Firestore + Firebase Authentication (Google Sign-In for admin)
- **File Storage**: Supabase private Storage for eBook PDFs; Firebase Storage for gated resources and article attachments
- **Security**: Eight-Pillar `firestore.rules`, HMAC-SHA256 signed 30-day content gating cookies/tokens, server-side Firebase ID token verification (`verifyIdToken`), and rate-limited form endpoints

## Project Structure

- `server.ts` — Express server, rate limiters, email delivery abstraction, signed gating tokens, FX rate proxy, translation proxy, ad/analytics status endpoints, `sitemap.xml`, `robots.txt`
- `src/config/` — Firebase initialization, environment helpers, route definitions
- `src/theme/` — CSS token system (warm white light default / deep navy & metallic gold dark mode)
- `src/i18n/` — Browser language detection, English translation dictionary, translation adapter
- `src/types/` — Strongly typed domain models matching `firebase-blueprint.json`
- `src/services/` — Firestore repositories, ErrorBoundary/FirestoreErrorInfo handlers, analytics/consent manager, FX & API clients
- `src/components/` — JPP monogram, 3-zone top bar, footer, floating WhatsApp button, gated unlock modal, cookie consent banner
- `src/pages/public/` — All 15 public routes (`/`, `/about`, `/my-journey`, `/what-i-do`, `/products`, `/business-opportunity`, `/creative-work`, `/resources/ebook`, `/resources`, `/insights`, `/insights/:slug`, `/contact`, legal pages)
- `src/pages/admin/` — Private SaaS CMS dashboard (`/admin/*`)

## Environment Setup

See `.env.example` for server-side environment variables, including Supabase private eBook storage, outbound email (Resend or SMTP), FX rate, translation, and ad connectors. The Supabase service-role key must remain server-side and must never be exposed to the frontend.

## Scripts

- `npm run dev` — Starts Express + Vite dev server on port 3000
- `npm run build` — Compiles production bundle
- `npm run lint` — Runs TypeScript check (`tsc --noEmit`)
- `npm run lint:rules` — Validates `firestore.rules` with `@firebase/eslint-plugin-security-rules`
