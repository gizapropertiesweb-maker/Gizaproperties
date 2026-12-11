# Giza Properties

Giza Properties is organized as a React/Vite frontend in `frontend/` and an Express/MongoDB API in `backend/`. The root npm workspace provides commands to run and build both applications.

## Requirements

- Node.js 20 or newer
- MongoDB running locally, or a MongoDB connection URI

## Run locally

1. Install dependencies from the GIZA project root with `npm install`.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` to your MongoDB connection string.
3. Start the frontend and API from the GIZA project root with `npm run dev`.
4. Open `http://localhost:5173`.

The Vite development server in `frontend/` proxies `/api` requests to the Express API in `backend/` on port `5000`. The API listens on the port in `PORT`, or `5000` by default. You can also start each workspace independently with `npm run dev:web` and `npm run dev:api`.

## Frontend images

Put images imported by React components in `frontend/src/assets/`. See [frontend/src/assets/README.md](frontend/src/assets/README.md) for examples. Keep fixed-URL files such as the site logo in `frontend/public/`. Property images uploaded through the admin dashboard are stored as URLs and do not need to be added to either folder.

## Properties

The homepage reads published listings from `GET /api/properties`. Add documents to the `properties` collection with `published: true` to show them. Each listing can include `title`, `location`, `city`, `status` (`For sale` or `For rent`), `price`, `bedrooms`, `bathrooms`, `areaSqm`, `imageUrl`, `imageAlt`, and `featured`. Featured and recently updated listings appear first; up to 60 are shown on the homepage.

Visitors can filter listings by location, status, bedrooms, and price range. Property details include a property-specific inquiry form; visitor inquiries are saved to MongoDB with the associated property.

`GET /api/health` reports API and database connection status. If MongoDB is not configured or available, the listings endpoint returns a service-unavailable response and the homepage displays an availability message.

## Admin dashboard

Open `/gizaadmin` or use the Gizaadmin link at the bottom of the homepage. The dashboard lets the signed-in administrator create, edit, publish, feature, and delete property listings, and review and manage visitor inquiries.

Set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and a unique, long `SESSION_SECRET` in `backend/.env`, then restart the server. Change `CLIENT_ORIGIN` to your public website origin in production. Keep `.env` private. Property management requires MongoDB to be connected; sign-in is rate-limited and uses an HTTP-only, same-site session cookie.

Set `IMGBB_API_KEY` in `backend/.env` to enable image uploads in the admin dashboard. The API key stays on the server. Upload a JPEG, PNG, or WebP main image for the homepage card, then add up to 12 gallery images for the property's detail page. Each image must be 8 MB or smaller. Uploaded HTTPS URLs are stored with the property in MongoDB.

Published property cards open `/properties/:id`, where visitors can browse the main image and gallery thumbnails.

## Production

Run `npm run build` to create the frontend bundle in `frontend/dist`, then set `NODE_ENV=production`, `MONGODB_URI`, `SESSION_SECRET`, and `CLIENT_ORIGIN` in the hosting service's environment before running `npm start` from the GIZA project root. Express serves the API and the built frontend. The API binds to `0.0.0.0` and the port supplied by the host. If MongoDB is temporarily unavailable, the API remains up, reports database health as unavailable, and retries the connection with increasing delays.

For MongoDB Atlas, verify that the cluster is running and that the Atlas Network Access IP access list allows the Render service's outbound IP addresses. In Render, find the service's outbound IP addresses/ranges and allow only those in Atlas, preserving any CIDR ranges Render provides (a single IP can use `/32`); avoid broad access rules such as `0.0.0.0/0`. Set `MONGODB_URI` as a secret environment variable on the Render backend service, using the Atlas-provided connection string and the intended database name. If the database user's password contains reserved URI characters, percent-encode those characters in the URI. Redeploy after changing Render variables or Atlas access settings.
