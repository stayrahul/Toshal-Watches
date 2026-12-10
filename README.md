# Toshal Watches

Luxury watch showroom and e-commerce boutique in Baneshwor, Kathmandu, Nepal — featuring curated wristwatches, architectural silent-sweep wall clocks, private showroom viewing bookings, and a passcode-protected admin console.

## Stack

- **Frontend:** React 19, React Router, Tailwind CSS v4 (`@tailwindcss/cli`), Motion, Lucide Icons
- **Backend & Bundling:** Node.js, Express, `esbuild`, `tsx`
- **Tests:** Node built-in test runner (`tsx --test`)

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Optionally copy `.env.example` to `.env` and customize `ADMIN_PASSCODE` (defaults to `TOSHAL2026`):
   ```bash
   cp .env.example .env
   ```

3. Start the development server (watches `src/`, rebuilds CSS/JS, serves on `http://localhost:3000`):
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Run `esbuild`, `@tailwindcss/cli`, and Express in watch mode on port `3000`
- `npm run build` — Create production bundle in `dist/`
- `npm start` / `npm run preview` — Serve the production build via Express
- `npm run lint` — Run TypeScript typechecking (`tsc --noEmit`)
- `npm test` — Run commerce unit tests
