# AS Career Coaching

This Vite app uses React, React Router, Tailwind CSS, and locally hosted Inter and Source Serif 4.

From this directory, use Node 22 and install dependencies with `npm ci`.

- `npm run dev` starts the development server.
- `npm run build` writes the production site to `dist`.
- `npm run preview` serves the production build locally.
- `npm run lint` runs ESLint.
- `npm test` runs Vitest with coverage.

The app includes Home, About, Privacy, Book, and the auth callback. Vercel serves the app shell for direct visits to client routes and routes submissions to `/api/signup`.

Booking displays a closed state until the browser variables in `.env.example` are configured. Configure the server variables in Vercel, register each deployment origin's `/auth/callback` as an allowed redirect in Supabase Auth, and run `supabase/migrations/0001_signups.sql` in the Supabase project. The PKCE link must be opened in the browser where it was requested. Alejandro reviews submissions in the Supabase dashboard.

Set `VITE_SITE_URL` to the public site origin in Vercel. The build embeds share metadata in the HTML for each route and emits `dist/sitemap.xml` when that origin is configured. Without it, the site omits canonical and Open Graph page URLs and skips sitemap generation. The build adds the sitemap URL to `robots.txt` when the origin is configured.

Vercel deployments load Web Analytics and Speed Insights. Booking clicks send a fixed CTA location, and a successful signup sends an intro-chat event with no properties.

## Launch checklist

- [ ] Create the Supabase project and run `supabase/migrations/0001_signups.sql`.
- [ ] In the `as-coaching` Vercel project, set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`.
- [ ] Set the Turnstile site key as `VITE_TURNSTILE_SITE_KEY` and configure `TURNSTILE_SECRET_KEY`.
- [ ] Once the domain is chosen, set `VITE_SITE_URL` and allow the site's `/auth/callback` URL in Supabase Auth.
- [ ] Replace `[TODO: contact email]` on the Privacy page with Alejandro's privacy contact email.
- [ ] Enable Web Analytics and Speed Insights in the Vercel project.
