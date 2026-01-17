
# Deployment Guide for UM Delivery System

## 1. Prerequisites
- **Docker** & **Docker Compose** (v2+) installed.
- **Node.js 18+** (only if building outside Docker).
- **Java 21 (JDK)** & **Maven** (only if building outside Docker).

## 2. Environment Configuration

### Backend (`api/.env`)
Create `api/.env` (do not commit this file):

```bash
# --- Database ---
POSTGRES_DB=umdelivery
POSTGRES_USER=umdelivery
# CHANGE THIS IN PRODUCTION
POSTGRES_PASSWORD=change_me_strong_password
POSTGRES_HOST=db
POSTGRES_PORT=5432

# --- App Security ---
# Generate a random 32+ char string
JWT_SECRET=change_me_very_long_random_secret_minimum_32_chars
# Allowed Origins (Comma separated)
CORS_ALLOWED_ORIGINS=http://localhost:3000,https://your-frontend-domain.com

# --- Admin Account (Seeded ONLY IF MISSING) ---
# NOTE: The system will only create this user if no user with this email exists.
# It will NOT overwrite the password of an existing admin.
ADMIN_EMAIL=osmanaminshareef40@gmail.com
ADMIN_PASSWORD=change_me_strong_password
```

### Frontend (`web/um-delivery-web/.env.local`)
Create `web/um-delivery-web/.env.local` (do not commit this file):

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
```

## 3. Deployment Steps

### Option A: Docker Compose (Local / Single Host)
This is the recommended way to run the full stack locally or on a single VPS.

> **Production Note**: The provided `docker-compose.yml` includes healthchecks and `restart: unless-stopped` policies to prevent race conditions and ensure high availability.

1. **Start Services**:
   From the root of the repository:
   ```bash
   docker compose up -d --build
   ```

2. **Verify Logs**:
   ```bash
   docker compose logs -f api
   ```
   Wait for "Started ApiApplication" and "Flyway Migrations: APPLIED".

3. **Access Application**:
   - **Frontend**: [http://localhost:3000](http://localhost:3000)
   - **Backend API**: [http://localhost:8080/api](http://localhost:8080/api)
   - **Admin Login**: Use the credentials defined in `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

### Option B: Cloud Hosting (Render + Vercel)

#### Backend (Render.com)
1. **New Web Service** -> Select "Docker" environment.
2. **Environment Variables** (Do NOT upload .env files):
   - `SPRING_DATASOURCE_URL`: `jdbc:postgresql://<render-db-host>:5432/umdelivery`
   - `SPRING_DATASOURCE_USERNAME`: `db_user`
   - `SPRING_DATASOURCE_PASSWORD`: `db_pass`
   - `JWT_SECRET`: (Your secure secret)
   - `CORS_ALLOWED_ORIGINS`: `https://your-vercel-app.vercel.app`
   - `ADMIN_EMAIL`: `osmanaminshareef40@gmail.com`
   - `ADMIN_PASSWORD`: (Your secure password)

#### Frontend (Vercel)
1. **Import Project** -> `web/um-delivery-web`.
2. **Environment Variables**:
   - `NEXT_PUBLIC_API_BASE_URL`: `https://your-render-app.onrender.com`

## 4. Security Hardening Checklist
- [ ] **Rotate Secrets**: Ensure `JWT_SECRET` and `ADMIN_PASSWORD` are changed from defaults.
- [ ] **Bootstrap Admin**: After first successful production login, remove `ADMIN_PASSWORD` from environment (keep `ADMIN_EMAIL` only if needed) to reduce risk.
- [ ] **HTTPS**: Ensure Render / Nginx / CDN is serving traffic via HTTPS.
- [ ] **Auth Contract**: API expects `Authorization: Bearer <JWT>` on all protected routes.
- [ ] **No Cookies**: Frontend does NOT use cookies (`credentials: include` is disabled).
- [ ] **CORS**: In production, restrict `CORS_ALLOWED_ORIGINS` to *only* your frontend domain. Use exact origins only (scheme + host + optional port), no trailing slash. If using Vercel previews, add the preview domain(s) explicitly or disable previews.

## 5. Troubleshooting
- **API Health**: `GET /api/health` should return 200 OK.
- **403 Access Denied**: Check that the `Authorization: Bearer <token>` header is being sent.
- **WebSocket Auth**: Connection to `/ws` may succeed without auth, but server-side authorization must be enforced on any subscribe/send destinations. Verify unauthorized clients cannot receive privileged updates. Ensure your load balancer supports WebSocket upgrades (HTTP 101).
- **Rollback**: If a deployment fails, redeploy the last known good image/tag with the same `JWT_SECRET` to avoid invalidating active sessions.


