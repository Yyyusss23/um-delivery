# Deployment Guide: UM Delivery System

This guide outlines how to deploy the UM Delivery System using a modern, free-tier friendly stack:
- **Database**: [Neon](https://neon.tech) (Serverless PostgreSQL)
- **Backend**: [Render](https://render.com) (Docker Hosting)
- **Frontend**: [Vercel](https://vercel.com) (Next.js Hosting)

---

## Prerequisites
- GitHub account (where this repository is hosted).
- Accounts on Neon, Render, and Vercel.

---

## 1. Database Setup (Neon)

1.  Log in to [Neon Console](https://console.neon.tech).
2.  **Create a Project**: Name it `um-delivery`.
3.  **Get Connection String**:
    - In the dashboard, look for the **Connection Details** section.
    - Select **Java / JDBC** to get the formatted URL.
    - It will look like: `jdbc:postgresql://ep-xyz.region.aws.neon.tech:5432/neondb?sslmode=require&user=...&password=...`
    - Keep `username` and `password` handy.

---

## 2. Backend Deployment (Render)

1.  Log in to [Render Dashboard](https://dashboard.render.com).
2.  Click **New +** -> **Web Service**.
3.  **Connect GitHub**: Select the `um-delivery` repository.
4.  **Configure Service**:
    - **Name**: `um-delivery-api`
    - **Region**: Choose same/close to your Neon region (e.g., Singapore).
    - **Runtime**: **Docker**
    - **Root Directory**: `.` (leave empty or dot)
    - **Dockerfile Path**: `api/Dockerfile` (Important!)
5.  **Environment Variables**:
    Add the following variables (Key = Value):
    - `SPRING_DATASOURCE_URL`: (Paste your Neon JDBC URL)
    - `SPRING_DATASOURCE_USERNAME`: (Your Neon user)
    - `SPRING_DATASOURCE_PASSWORD`: (Your Neon password)
    - `FRONTEND_ORIGIN`: `*` (Initially allow all, update to Vercel URL later)
    - `SERVER_PORT`: `8080`
6.  Click **Create Web Service**.
    - Render will start building the Docker image. This may take 5-10 minutes.
    - Once "Live", copy the **Service URL** (e.g., `https://um-delivery-api.onrender.com`).

---

## 3. Frontend Deployment (Vercel)

1.  Log in to [Vercel Dashboard](https://vercel.com/dashboard).
2.  Click **Add New...** -> **Project**.
3.  **Import Git Repository**: Select `um-delivery`.
4.  **Configure Project**:
    - **Framework Preset**: Next.js (Default)
    - **Root Directory**: Click "Edit" and select `web/um-delivery-web`.
    - **Environment Variables**:
        - Key: `NEXT_PUBLIC_API_BASE_URL`
        - Value: `https://um-delivery-api.onrender.com` (Your Render URL, **without trailing slash**)
5.  Click **Deploy**.
    - Vercel will build and deploy the frontend.
    - Once complete, you will get a **Deployment URL** (e.g., `https://um-delivery-web.vercel.app`).

---

## 4. Final Integration

1.  **Secure Backend CORS**:
    - Go back to Render Dashboard -> `um-delivery-api` -> Environment.
    - Update `FRONTEND_ORIGIN` to your actual Vercel URL (e.g., `https://um-delivery-web.vercel.app`).
    - Render will automatically restart the service.

2.  **Verify**:
    - Open your Vercel URL.
    - Try logging in (Admin or Rider).
    - If efficient, everything works!

---

## Troubleshooting

-   **Backend Fails to Start**: Check Render "Logs". If DB connection fails, check `SPRING_DATASOURCE_URL` syntax. Ensure `sslmode=require` is present for Neon.
-   **Frontend API Errors**: Check `NEXT_PUBLIC_API_BASE_URL` in Vercel settings. It must match the running backend URL.
-   **CORS Errors**: Ensure `FRONTEND_ORIGIN` matches the Vercel URL exactly (no trailing slash usually preferred).
