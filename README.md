# Northwear — Backend API

REST API for the Northwear men's fashion store, built with **Node.js, Express 5, TypeScript, MongoDB and Mongoose**.
It serves the React frontend in `../mens-fashion-store`.

## Getting started

Requirements: Node.js 20+ and MongoDB 6+ running locally (or a MongoDB Atlas connection string).

```bash
npm install
cp .env.example .env      # then set MONGO_URI and two strong JWT secrets
npm run seed              # load the demo catalogue, users and orders
npm run dev               # http://localhost:3000/api (restarts on file changes)
```

| Script                 | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | Start the API with nodemon + tsx                |
| `npm run build`        | Compile TypeScript to `dist/`                   |
| `npm start`            | Run the compiled server (`node dist/server.js`) |
| `npm run typecheck`    | Type-check without emitting                     |
| `npm run seed`         | **Wipe** the database and insert the demo data  |
| `npm run seed:destroy` | Wipe the database only                          |

### Run the whole project with Docker

`docker-compose.yml` in this folder runs MongoDB, the API and the frontend together. It needs Docker, a filled-in
`.env` here, and the frontend repo next to this one as `../northwear-frontend`.

```bash
docker compose up              # start everything → http://localhost:8080 (add -d to run in the background)
docker compose up --build      # the same, after changing code
docker compose logs -f         # follow the logs
docker compose down            # stop and remove the containers; the data is kept
docker compose down -v         # also DELETE the database; the next start loads the demo data again
```

- Nginx serves the frontend on port 8080 and forwards `/api` to the backend. The API is also at `http://localhost:3000/api`.
- The API connects to the MongoDB container at `mongodb://mongodb:27017/northwear`. From your machine (Compass, mongosh)
  use `mongodb://localhost:27018/northwear`.
- The data lives in the Docker volume `northwear_mongo-data`, so it survives stopping, restarting and removing the containers.
- The first start loads the demo data. Later starts skip this because the database already has users.
- Compose sets `MONGO_URI`, `NODE_ENV`, `PORT` and `CLIENT_URL` itself, whatever `.env` says. `npm run dev` and
  `npm run seed` still use the `MONGO_URI` in `.env`.
- The images hold built code, so use `--build` after changing it. For live reload, use `npm run dev`.

### Demo accounts (after `npm run seed`)

| Role     | Email               | Password | Notes                      |
| -------- | ------------------- | -------- | -------------------------- |
| Admin    | admin@northwear.com | admin123 |                            |
| Customer | rahul@example.com   | user123  | Has 2 orders               |
| Customer | arjun@example.com   | user123  | Has 1 order                |
| Customer | vikram@example.com  | user123  | Deactivated: cannot log in |

## Environment variables

| Variable                    | Default                               | Purpose                                                                |
| --------------------------- | ------------------------------------- | ---------------------------------------------------------------------- |
| `NODE_ENV`                  | `development`                         | `production` hides stack traces and requires strong secrets            |
| `PORT`                      | `3000`                                | HTTP port                                                              |
| `CLIENT_URL`                | `http://localhost:5173`               | Allowed frontend origin(s), comma-separated (CORS + cookies)           |
| `MONGO_URI`                 | `mongodb://127.0.0.1:27017/northwear` | Database connection string                                             |
| `JWT_ACCESS_SECRET`         | —                                     | Signs access tokens (32+ characters in production)                     |
| `JWT_ACCESS_EXPIRES_IN`     | `15m`                                 | Access token lifetime                                                  |
| `JWT_REFRESH_SECRET`        | —                                     | Signs refresh tokens (must differ from the access secret)              |
| `JWT_REFRESH_EXPIRES_IN`    | `7d`                                  | Refresh token / session lifetime                                       |
| `BCRYPT_SALT_ROUNDS`        | `12`                                  | Password hashing cost                                                  |
| `COOKIE_SAME_SITE`          | `lax`                                 | Use `none` (with HTTPS) if the API and frontend are on different sites |
| `RATE_LIMIT_WINDOW_MINUTES` | `15`                                  | Rate-limit window                                                      |
| `RATE_LIMIT_MAX`            | `1000`                                | Requests per IP per window, whole API                                  |
| `AUTH_RATE_LIMIT_MAX`       | `20`                                  | Login/register/refresh attempts per IP per window                      |

## Project structure

```
src/
├── config/        env.ts (validated env), db.ts (Mongoose connection), cors.ts
├── constants/     Roles, sizes, order statuses, sort options, shipping rules, limits
├── models/        User, Category, Product, Cart, Wishlist, Order (Mongoose schemas)
├── validations/   express-validator rule sets per resource
├── middleware/    auth (protect / authorize / adminOnly), validate, error handler,
│                  rate limiters, body sanitizer
├── services/      Business logic and database access (one file per resource)
├── controllers/   Thin HTTP handlers: read the request, call a service, send the response
├── routes/        Express routers, mounted under /api in routes/index.ts
├── utils/         ApiError, response helpers, pagination, logger, string helpers
├── types/         Shared types and the Express `req.user` augmentation
├── seed/          Demo data and the seeder script
├── app.ts         Express app (middleware stack)
└── server.ts      Connects to MongoDB, starts the server, graceful shutdown
```

**Request flow:** `route → rate limit → validation → protect/authorize → controller → service → model`.
Express 5 forwards rejected promises from async handlers to the error middleware, so no `try/catch` wrappers are needed.

## API

Base URL: `http://localhost:3000/api`. Every response uses one envelope:

```jsonc
{ "success": true, "message": "optional", "data": <T> }
// paginated lists add: "pagination": { "page", "limit", "total", "pages" } (+ "facets" / "statusCounts")
// errors: { "success": false, "message": "Human readable", "errors": { "field": "message" } }
```

Status codes: `400` bad input · `401` not logged in / token expired · `403` not allowed or account deactivated ·
`404` not found · `409` conflict (duplicate email/name, category in use, invalid status change) ·
`422` validation failed · `429` rate limited.

Access: 🌐 public · 🔒 logged in · 👑 admin.

### Auth

| Method | Endpoint         |     | Body                                       | Returns                            |
| ------ | ---------------- | --- | ------------------------------------------ | ---------------------------------- |
| POST   | `/auth/register` | 🌐  | `{ firstName, lastName, email, password }` | `{ user, token }` + refresh cookie |
| POST   | `/auth/login`    | 🌐  | `{ email, password }`                      | `{ user, token }` + refresh cookie |
| POST   | `/auth/refresh`  | 🌐  | — (uses the `refreshToken` cookie)         | `{ user, token }` + new cookie     |
| POST   | `/auth/logout`   | 🌐  | —                                          | `null`, ends the session           |
| GET    | `/auth/me`       | 🔒  | —                                          | `User`                             |

### Users

| Method | Endpoint             |     | Body / Query                        | Returns          |
| ------ | -------------------- | --- | ----------------------------------- | ---------------- |
| GET    | `/users/me`          | 🔒  | —                                   | `User`           |
| PATCH  | `/users/me`          | 🔒  | `{ firstName?, lastName?, phone? }` | `User`           |
| PATCH  | `/users/me/password` | 🔒  | `{ currentPassword, newPassword }`  | `null`           |
| GET    | `/users`             | 👑  | `?search&role&page&limit`           | `User[]` (paged) |
| GET    | `/users/:id`         | 👑  | —                                   | `User`           |
| PATCH  | `/users/:id`         | 👑  | `{ role?, isActive? }`              | `User`           |
| DELETE | `/users/:id`         | 👑  | —                                   | `{ _id }`        |

### Categories

| Method | Endpoint                |     | Body                            | Returns                            |
| ------ | ----------------------- | --- | ------------------------------- | ---------------------------------- |
| GET    | `/categories`           | 🌐  | —                               | `Category[]` (with `productCount`) |
| GET    | `/categories/:idOrSlug` | 🌐  | —                               | `Category`                         |
| POST   | `/categories`           | 👑  | `{ name, description, image }`  | `Category`                         |
| PUT    | `/categories/:id`       | 👑  | any of the above                | `Category`                         |
| DELETE | `/categories/:id`       | 👑  | — (`409` while products use it) | `{ _id }`                          |

### Products

| Method | Endpoint              |     | Body / Query                                                                                      | Returns                                   |
| ------ | --------------------- | --- | ------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| GET    | `/products`           | 🌐  | `?search&category&minPrice&maxPrice&sort&featured&inStock&page&limit`                             | `Product[]` (paged) + `facets.categories` |
| GET    | `/products/:idOrSlug` | 🌐  | —                                                                                                 | `Product`                                 |
| POST   | `/products`           | 👑  | `{ name, description, price, originalPrice?, category, images, sizes, colors, stock, featured? }` | `Product`                                 |
| PUT    | `/products/:id`       | 👑  | any of the above (`originalPrice: null` removes a discount)                                       | `Product`                                 |
| DELETE | `/products/:id`       | 👑  | — (also removed from carts and wishlists)                                                         | `{ _id }`                                 |

`category` accepts a category `_id` or slug. `sort` is one of `newest`, `price-asc`, `price-desc`, `name-asc`, `rating`.
`facets.categories` gives the count per category for the current search and price filters (ignoring the category filter).

### Cart (🔒)

| Method | Endpoint              | Body                                                             | Returns      |
| ------ | --------------------- | ---------------------------------------------------------------- | ------------ |
| GET    | `/cart`               | —                                                                | `CartItem[]` |
| POST   | `/cart/items`         | `{ productId, size, color, quantity }`                           | `CartItem[]` |
| PATCH  | `/cart/items/:itemId` | `{ quantity }`                                                   | `CartItem[]` |
| DELETE | `/cart/items/:itemId` | —                                                                | `CartItem[]` |
| DELETE | `/cart`               | —                                                                | `[]`         |
| POST   | `/cart/merge`         | `{ items: [{ productId, size, color, quantity }] }` (guest cart) | `CartItem[]` |

Size, colour and stock are checked on every change, and quantities are capped at the available stock (max 20).
`CartItem` is `{ id, productId, name, image, price, size, color, quantity, stock }`, with the price and stock read live from the product.

### Wishlist (🔒)

| Method | Endpoint               | Returns          |
| ------ | ---------------------- | ---------------- |
| GET    | `/wishlist`            | `WishlistItem[]` |
| POST   | `/wishlist/:productId` | `WishlistItem[]` |
| DELETE | `/wishlist/:productId` | `WishlistItem[]` |
| DELETE | `/wishlist`            | `[]`             |

### Orders

| Method | Endpoint             |     | Body / Query                                                         | Returns                            |
| ------ | -------------------- | --- | -------------------------------------------------------------------- | ---------------------------------- |
| POST   | `/orders`            | 🔒  | `{ items: [{ productId, size, color, quantity }], shippingAddress }` | `Order`                            |
| GET    | `/orders/mine`       | 🔒  | —                                                                    | `Order[]`                          |
| GET    | `/orders/:id`        | 🔒  | — (owner or admin)                                                   | `Order`                            |
| PATCH  | `/orders/:id/cancel` | 🔒  | — (only while `pending` or `processing`)                             | `Order`                            |
| GET    | `/orders`            | 👑  | `?status&search&page&limit`                                          | `Order[]` (paged) + `statusCounts` |
| PATCH  | `/orders/:id/status` | 👑  | `{ status }`                                                         | `Order`                            |

Placing an order recalculates every price on the server, reserves stock atomically (so two buyers can't take the
last item), adds shipping (₹99 below ₹1,999) and empties the cart. Cancelling puts the stock back.
Allowed status changes: `pending → processing | shipped | delivered | cancelled`, `processing → pending | shipped | delivered | cancelled`, `shipped → delivered`.
`delivered` and `cancelled` are final.

### Admin and health

| Method | Endpoint       |     | Returns                                                                                                                  |
| ------ | -------------- | --- | ------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/admin/stats` | 👑  | `{ revenue, totalOrders, pendingOrders, totalProducts, totalCategories, totalUsers, customers, lowStock, recentOrders }` |
| GET    | `/health`      | 🌐  | `{ status: "ok", database: "connected", uptime }`                                                                        |

## Authentication

- **Access token:** a JWT that lasts 15 minutes. It is returned in the response body, the frontend keeps it, and it is sent as `Authorization: Bearer <token>`.
- **Refresh token:** a JWT that lasts 7 days, stored in an `httpOnly` cookie limited to `/api/auth`, so page scripts can never read it. `POST /auth/refresh` issues a new pair and replaces the old refresh token.
- **Ending sessions:** logout, a password change and an admin deactivating the account each increase the user's `tokenVersion`. That ends every refresh token issued before.
- **Every protected request** reloads the user from MongoDB. A deleted or deactivated account is refused straight away (`401` or `403`), and a role change applies immediately.
- **Passwords** are hashed with bcrypt and never returned. Login gives the same error for an unknown email and a wrong password.

## Security

- `helmet` security headers. CORS allows only the origins in `CLIENT_URL`, with credentials.
- Rate limiting on the whole API (`RATE_LIMIT_MAX`) plus a stricter limiter on login, register and refresh.
- Every input is validated with `express-validator`. Bodies are limited to 100 kB.
- NoSQL-injection protection: the query string is parsed as flat strings only, and `$` or dotted keys are stripped from bodies.
- Admin write endpoints accept only whitelisted fields, so `role`, `rating` and the like can't be set through other endpoints.
- One central error handler maps Mongoose and JWT errors to clean responses, and hides stack traces in production.
