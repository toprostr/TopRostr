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
