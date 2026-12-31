# SettleGrid

A full-stack web app for tracking shared expenses, splitting bills, and settling balances in PKR — built for homes, hostels, apartments, and offices.

## What It Does

- **Spaces:** Create and manage shared living or work spaces with members.
- **Dashboard:** View expense summaries and key insights in one place.
- **Settlements:** Track who owes whom and mark balances as settled.
- **History:** Browse past records with filters, badges, and pagination.
- **Auth:** Sign up and log in with JWT and email OTP verification.

## Tech Stack

- **Frontend:** React 19, Vite, React Router 7, Tailwind CSS v4, Recharts, Lucide React, Axios
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT & Email OTP Auth
- **Deployment:** GitHub & Vercel

## Key Frontend Files

- `src/main.jsx` — App entry point and demo data setup
- `src/App.jsx` — Routes and protected page checks (`/dashboard`, `/history`, `/spaces`, `/settlements`)
- `src/styles/theme.css` — Colors, fonts, and base layout rules
- `src/styles/pages.css` — Styles for cards, tables, buttons, navigation, and mobile layouts
- `src/styles/auth-landing.css` — Styles for the Landing and Auth pages

## How to Run Locally

1. Install packages:

   ```bash
   npm install
   ```

2. Start the app:

   ```bash
   npm run dev
   ```

3. Build for production:

   ```bash
   npm run lint
   npm run build
   ```