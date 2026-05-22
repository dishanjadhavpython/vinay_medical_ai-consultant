# Vinay AI Consultation Service

## 1) What This App Does

This is a secure medical consultation assistant.  
Doctors sign in, enter visit details + notes, and get a streamed AI-generated output with:

- Summary of visit for records
- Next steps for the doctor
- Draft email to patient

## 2) Technologies Used

- **Frontend:** Next.js (Pages Router), React, TypeScript
- **Auth:** Clerk (`@clerk/nextjs`)
- **Streaming UI:** `@microsoft/fetch-event-source`
- **AI:** OpenAI Node SDK (`openai`)
- **UI libraries:** `lucide-react`, `react-datepicker`, `react-markdown`, `remark-gfm`, `remark-breaks`
- **Styling:** global CSS (`styles/globals.css`)
- **Deployment target:** Vercel

## 3) Project Structure (Important Files)

- `pages/index.tsx` - landing page
- `pages/product.tsx` - authenticated consultation workspace
- `pages/api/consultation-summary.ts` - server API route (OpenAI streaming)
- `pages/sign-in/[[...index]].tsx` - sign-in UI
- `pages/sign-up/[[...index]].tsx` - sign-up UI
- `proxy.ts` - Clerk middleware protection
- `.env.local` - local environment configuration

## 4) How To Create This App (From Scratch)

1. Create Next.js + TypeScript app.
2. Install dependencies:
   - `@clerk/nextjs`
   - `@microsoft/fetch-event-source`
   - `openai`
   - `lucide-react`
   - `react-datepicker`
   - `react-markdown`
   - `remark-gfm`, `remark-breaks`
3. Wrap app with `ClerkProvider` in `_app.tsx`.
4. Add sign-in/sign-up routes with Clerk components.
5. Protect `/product` route using Clerk middleware in `proxy.ts`.
6. Build consultation form in `pages/product.tsx`.
7. Create `pages/api/consultation-summary.ts`:
   - Validate request body
   - Check Clerk auth server-side
   - Call OpenAI with stream enabled
   - Return SSE stream to frontend
8. On frontend, call `/api/consultation-summary` using `fetchEventSource`.
9. Render streamed markdown output.
10. Style app with global CSS.

## 5) Local Setup

1. Install dependencies:
   - `npm install`
2. Create `.env.local`:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...`
   - `CLERK_SECRET_KEY=...`
   - `OPENAI_API_KEY=...`
   - `OPENAI_MODEL=gpt-5-nano` (or your preferred model)
3. Start app:
   - `npm run dev`
4. Open:
   - `http://localhost:3000` (or next available port)

## 6) Vercel Deployment Setup

1. Push code to GitHub/GitLab/Bitbucket.
2. Import project in Vercel.
3. Add environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (optional)
4. Deploy.
5. In Clerk dashboard:
   - Add your Vercel domain to allowed origins/redirect URLs.

## 7) How To Improve This App

- Add rate limiting on `/api/consultation-summary`.
- Add audit logging per user/session for medical traceability.
- Add stronger prompt controls and output schema validation.
- Add retry/fallback model strategy for OpenAI failures.
- Add PHI-safe redaction before model submission.
- Add per-clinic templates (specialty-based prompts).
- Store generated summaries in database with history/versioning.
- Add tests:
  - API route validation tests
  - Auth-protected route tests
  - End-to-end stream flow tests
- Add observability:
  - structured logs
  - latency/error metrics
  - request IDs
- Add role-based access control (doctor/admin/staff).

## 8) Quick Commands

- `npm run dev` - start local dev server
- `npm run lint` - TypeScript checks
- `npm run build` - production build check
- `npm run start` - run production build locally

## 9) Clerk Authentication Integration (Detailed)

### A) Create Clerk App

1. Go to Clerk Dashboard and create a new application.
2. Enable sign-in/sign-up methods you want (email, Google, etc.).
3. Copy keys:
   - Publishable Key
   - Secret Key

### B) Environment Variables

Add these in `.env.local` and Vercel:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...`
- `CLERK_SECRET_KEY=...`

### C) Wrap Next App with ClerkProvider

In `pages/_app.tsx`, wrap the root:

- Import `ClerkProvider` from `@clerk/nextjs`
- Wrap `<Component {...pageProps} />` inside `<ClerkProvider>`

### D) Add Auth Pages

Use Clerk components:

- `pages/sign-in/[[...index]].tsx` with `<SignIn />`
- `pages/sign-up/[[...index]].tsx` with `<SignUp />`

Set:

- `path`
- `routing="path"`
- redirect URLs to `/product`

### E) Protect Routes with Middleware

In `proxy.ts`:

1. Use `clerkMiddleware`.
2. Match protected route(s), e.g. `/product(.*)`.
3. Call `auth.protect()` and redirect unauthenticated users to `/sign-in`.

### F) Use Auth State in UI

In UI pages:

- `Show when="signed-in"` for authenticated UI.
- `Show when="signed-out"` for sign-in CTA.
- `UserButton` for account menu/session actions.

### G) Secure Server API Route

In `pages/api/consultation-summary.ts`:

1. Use `getAuth(req)` from `@clerk/nextjs/server`.
2. Reject if not signed in (`401`).
3. Process request only for authenticated users.

This ensures backend logic cannot be called anonymously even if frontend checks are bypassed.

### H) Clerk Domain Setup for Production

In Clerk dashboard, add Vercel URLs to allowed:

- redirect URLs
- origins
- any required frontend/backend URL lists

Without correct domain entries, login redirects/cookies can fail in production.

### I) Common Clerk Troubleshooting

- **401 in API route:** verify `CLERK_SECRET_KEY` exists in Vercel env.
- **Signed out loop:** check middleware matcher and redirect URLs.
- **Login works locally, fails on Vercel:** add exact deployed domain in Clerk settings.
- **JWT/template errors:** avoid hardcoding non-existent templates; use default session token unless custom template is configured.
