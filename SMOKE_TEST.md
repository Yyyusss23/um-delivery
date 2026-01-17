# Smoke Test Plan

Run these commands to verify the deployment health. Replace `API_URL` and `TOKEN` with actual values.

## 1. Health Check (CORS & Connectivity)
```bash
curl -v -X OPTIONS API_URL/orders \
  -H "Origin: https://your-frontend-domain.com" \
  -H "Access-Control-Request-Method: POST"
```
**Expect:** `200 OK` and `Access-Control-Allow-Origin` header present.

## 2. Authentication (Negative Test)
```bash
curl -v -X POST API_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"bad@test.com", "password":"wrong"}'
```
**Expect:** `401 Unauthorized` with JSON body `{"error":"Unauthorized", ...}`.

## 3. Order Validation (Negative Test)
*Requires valid Token (Login first or use dev token)*
```bash
curl -v -X POST API_URL/orders \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"orderCode":""}'
```
**Expect:** `400 Bad Request` with JSON body `{"error":"Validation Error", "details": {...}}`.

## 4. Public Data (Drivers)
```bash
curl -v API_URL/drivers
```
**Expect:** `200 OK` and JSON array of drivers.
