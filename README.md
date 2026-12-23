# underground

A Spotify API to add truly underground music

## Website

https://spotify.pasiotestudio.hu

## TECHNOLOGIES

### Backend

- **Runtime:** Node.js
- **Packages:** Express, Helmet, Cookie Parser, CORS, Dotenv, express-rate-limit, Axios, Prisma, Crypto, JSON Web Token, node-cache

The backend uses Prisma ORM 8 with PostgreSQL 15 or newer. Set `DATABASE_URL` in `backend/.env` to the PostgreSQL connection string. From `backend`, run `npm run db:contract` to emit the Prisma contract and `npm run db:init` to create the tables in a new, empty database. `db:init` does not transfer data from the previous MariaDB database; do not point it at a populated database.

### Frontend

- **Framework:** Next.js
- **Packages:** Axios, Tailwind CSS, ESLint

## Endpoints

- `/login` - Log in your Spotify account
- `/logout` - Delete tokens
- `/callback` - Redirect destination after login
- `/user` - Get the user's info
- `/user/token` - Get the access token
- `/test` - Test endpoint
