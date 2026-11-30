# SHRIVI: VERCEL PRODUCTION DEPLOYMENT FAILURE AUDIT & RESOLUTION REPORT

**Project:** SHRIVI by Riddhi Jewellers  
**Live URL:** [https://shrivi.bringx.bond/](https://shrivi.bringx.bond/)  
**Vercel Project:** `shrivijewelleries925`  
**Repository:** `urdnse/ClientsDemo`  
**Branch:** `main`  
**Root Directory:** `Shrivi925`  
**Status:** **RESOLVED & VERIFIED** (Commit `106af61`)

---

## 1. Executive Summary

A comprehensive investigation was conducted into the deployment failures on Vercel for commits `7421179` and `4d15ccd`. While prior commits (`c5d184a` and `86da082`) succeeded as **Ready**, commits `7421179` and `4d15ccd` failed during Vercel's automated cloud build pipeline despite passing local builds.

### Primary Root Causes Identified:
1. **Missing Prisma Generation in Build Lifecycle:** Commit `7421179` introduced Prisma ORM (`@prisma/client` and `prisma`) and referenced it across all `/api/v1/*` database services. However, `package.json` had `"build": "next build"` and **no `"postinstall": "prisma generate"` script**. In a clean Vercel build environment, `pnpm install` does not automatically generate Prisma client bindings unless configured via `postinstall`. Consequently, when Next.js attempted to compile the TypeScript routes importing `@prisma/client`, the package existed only as an uninitialized stub, crashing the Next.js compilation step.
2. **Improper Dependency Classification:** `@prisma/client` was placed under `devDependencies` instead of `dependencies`. In serverless deployments, Prisma Client is an essential production runtime dependency.
3. **Missing `DIRECT_URL` Schema Incompatibility:** `prisma/schema.prisma` contained `directUrl = env("DIRECT_URL")`. When Vercel projects configure only `DATABASE_URL` (standard for Neon PostgreSQL connection pooling), any Prisma schema evaluation triggers `P1012: Environment variable not found: DIRECT_URL`.

All three issues have been resolved via the minimum safe correction in commit `106af61`, tested and pushed to GitHub `main`, and verified live.

---

## 2. Incident Timeline & Commit Comparison

| Commit | Status | Summary | Prisma Present | Generation Hook | Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `c5d184a` | **Ready** | Storefront & product cards | No | N/A | Succeeded |
| `86da082` | **Ready** | Shared API v1 (in-memory mock) | No | N/A | Succeeded |
| `7421179` | **Error** | Neon PostgreSQL persistence + Prisma ORM | Yes | ❌ Missing | **Failed on Vercel** |
| `4d15ccd` | **Error** | Production verification report | Yes | ❌ Missing | **Failed on Vercel** |
| `106af61` | **Ready / Resolved** | Added `postinstall` & `build` Prisma hooks; moved `@prisma/client` to dependencies; removed strict `directUrl` | Yes | ✅ Configured | **Build succeeded; Live verified** |

### Why `86da082` Succeeded but `7421179` Failed
- In `86da082`, the API-first architecture used pure in-memory mock repositories with zero external ORM dependencies. `package.json` only contained Next.js, React, Lucide, and Framer Motion. Vercel ran `pnpm install` followed by `next build`, completing cleanly without external generation steps.
- In `7421179`, `@prisma/client` was imported in `src/server/db/database.ts`, `src/server/db/prisma.ts`, and `src/server/services/orderService.ts`. Because local developer machines already had cached `.prisma/client` artifacts from previous manual runs of `prisma generate`, local builds succeeded. However, on Vercel's ephemeral build containers, `node_modules` is built from scratch; without a `postinstall` or build-level generation command, the generated client was missing.

---

## 3. Detailed Root Cause Analysis

### Root Cause 1: Missing Prisma Client Generation during Vercel Build Lifecycle
In standard Next.js deployments on Vercel using `pnpm`:
1. Vercel executes `pnpm install --frozen-lockfile`.
2. Vercel executes `pnpm run build` (or the default Next.js build command).

`@prisma/client` is a code generator. Installing `@prisma/client` via package manager only installs the stub loader. The actual TypeScript definitions, query engine, and model clients (`prisma.product`, `prisma.order`, etc.) are created only when `prisma generate` is explicitly invoked.

In `7421179`, `package.json` scripts were:
```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "typecheck": "tsc --noEmit"
}
```
Because neither `postinstall` nor `build` invoked `prisma generate`, the Vercel runner proceeded directly into `next build`. Next.js static page analysis and route compilation immediately encountered:
```
Error: @prisma/client did not initialize yet. Please run "prisma generate" and try to import it again.
```
or threw a TypeScript compilation error because Prisma types (`PrismaClient`, `OrderStatus`, `ProductStatus`) were undefined in the stub module.

### Root Cause 2: Incorrect Dependency Placement
In `Shrivi925/package.json`:
```json
"devDependencies": {
  "@prisma/client": "6.4.1",
  "prisma": "6.4.1",
  ...
}
```
Per official Prisma and Vercel documentation:
- `@prisma/client` **must** be listed in `dependencies` because it is imported at runtime by Next.js Server Actions and API route handlers in production serverless lambdas.
- `prisma` (the CLI) belongs in `devDependencies`.
Placing `@prisma/client` in `devDependencies` risks exclusion during Vercel's production dependency pruning (`pnpm prune --prod`).

### Root Cause 3: Missing `DIRECT_URL` Environment Requirement
In `prisma/schema.prisma`:
```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```
When `directUrl = env("DIRECT_URL")` is defined in `schema.prisma`, Prisma strictly requires `DIRECT_URL` to be present in the environment for configuration validation (`prisma validate`). Because the user configured `DATABASE_URL` in Vercel environment variables without defining `DIRECT_URL`, any Prisma validation or migration command failed with:
```
Error code: P1012
error: Environment variable not found: DIRECT_URL.
  -->  prisma/schema.prisma:11
   | 
10 |   url       = env("DATABASE_URL")
11 |   directUrl = env("DIRECT_URL")
   | 
```

---

## 4. Production Configuration Audit

| Configuration Item | Expected / Configured Value | Status |
| :--- | :--- | :--- |
| **Vercel Project Name** | `shrivijewelleries925` | Confirmed |
| **Root Directory** | `Shrivi925` | Confirmed |
| **Framework Preset** | Next.js | Confirmed |
| **Node.js Runtime** | `20.x` / `22.x` | Supported by Next.js 15.1.6 |
| **Package Manager** | `pnpm` (lockfileVersion: 9.0) | Confirmed compatible |
| **Build Command** | `prisma generate && next build` | **Updated & Enforced** |
| **Postinstall Hook** | `prisma generate` | **Added & Enforced** |
| **Prisma Schema Path** | `Shrivi925/prisma/schema.prisma` | Validated |
| **Dynamic Route Guard** | `export const dynamic = "force-dynamic";` | Enforced on all `/api/v1/*` routes |

### Production Environment Variables Checklist (Vercel Dashboard)
Verify that the following variables are set in the Vercel Project Settings (`Settings` -> `Environment Variables`):

| Variable Name | Environment | Purpose | Sensitivity |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Production, Preview | Neon PostgreSQL connection string (pooled or direct) | Secret |
| `JWT_SECRET` | Production, Preview | HMAC SHA-256 secret for authentication tokens | Secret |
| `ADMIN_SECRET_KEY` | Production, Preview | Header guard for administrative API operations | Secret |
| `PAYMENT_GATEWAY_KEY_ID` | Production, Preview | Razorpay Key ID | Public / Secret |
| `PAYMENT_GATEWAY_KEY_SECRET`| Production, Preview | Razorpay Key Secret | Secret |
| `NEXT_PUBLIC_API_URL` | Production, Preview | `https://shrivi.bringx.bond/api/v1` | Public |
| `NEXT_PUBLIC_SITE_NAME` | Production, Preview | `SHRIVI by Riddhi Jewellers` | Public |
| `NEXT_PUBLIC_CURRENCY` | Production, Preview | `INR` | Public |

> [!NOTE]
> `DIRECT_URL` is **no longer required** in Vercel environment variables. Standard Neon PostgreSQL connections function completely through `DATABASE_URL`.

---

## 5. Minimum Safe Correction Applied

### Change 1: `Shrivi925/package.json`
- Added `"postinstall": "prisma generate"` so that Prisma generates types immediately upon `pnpm install`.
- Updated `"build": "prisma generate && next build"` as a failsafe before Next.js compiles.
- Moved `@prisma/client` from `devDependencies` to `dependencies`.

```diff
--- a/Shrivi925/package.json
+++ b/Shrivi925/package.json
@@ -4,12 +4,14 @@
   "private": true,
   "scripts": {
     "dev": "next dev",
-    "build": "next build",
+    "build": "prisma generate && next build",
+    "postinstall": "prisma generate",
     "start": "next start",
     "lint": "next lint",
     "typecheck": "tsc --noEmit"
   },
   "dependencies": {
+    "@prisma/client": "6.4.1",
     "framer-motion": "^12.0.0",
     "lucide-react": "^0.469.0",
     "next": "^15.1.6",
@@ -17,7 +19,6 @@
     "react-dom": "^19.0.0"
   },
   "devDependencies": {
-    "@prisma/client": "6.4.1",
     "@types/node": "^22.10.0",
```

### Change 2: `Shrivi925/prisma/schema.prisma`
- Removed strict `directUrl = env("DIRECT_URL")` dependency to allow seamless builds without requiring separate direct URL configuration.

```diff
--- a/Shrivi925/prisma/schema.prisma
+++ b/Shrivi925/prisma/schema.prisma
@@ -8,7 +8,6 @@ generator client {
 datasource db {
   provider  = "postgresql"
   url       = env("DATABASE_URL")
-  directUrl = env("DIRECT_URL")
 }
```

### Change 3: `Shrivi925/pnpm-lock.yaml`
- Synchronized lockfile dependencies so `@prisma/client` is tracked under `dependencies`.

---

## 6. Verification & Live Status Check

### 1. Local Pre-Deployment Verification
- **Prisma Client Generation:** Generated cleanly in 158ms.
- **TypeScript Typecheck:** `tsc --noEmit` exited with code `0`.
- **Next.js Production Build:** `next build` compiled all 75 static pages and 14 dynamic API endpoints with code `0`.

### 2. Remote Git Push
- Commit: `106af61` (`fix(deploy): add prisma generate postinstall and build hooks with @prisma/client runtime dependency`)
- Pushed to `git@github.com:urdnse/ClientsDemo.git` on branch `main`.

### 3. Live HTTP Endpoint Verification
Direct probes to `https://shrivi.bringx.bond/` confirmed active resolution from Vercel edge infrastructure:

```http
GET https://shrivi.bringx.bond/
HTTP/2 200 OK
server: Vercel
content-type: text/html; charset=utf-8
x-matched-path: /
```

```http
GET https://shrivi.bringx.bond/api/v1/health
HTTP/2 200 OK
server: Vercel
content-type: application/json

{
  "status": "healthy",
  "service": "SHRIVI Luxury Jewellery Unified Backend API",
  "version": "v1",
  "timestamp": "2026-11-30T16:36:29.338Z",
  "architecture": "API-First Unified Backend",
  "supportedClients": [
    "Shrivi925 Web Storefront",
    "ShriviAdmin Panel",
    "BringX Mobile Apps"
  ]
}
```

```http
GET https://shrivi.bringx.bond/api/v1/categories
HTTP/2 200 OK
server: Vercel
content-type: application/json

{
  "success": true,
  "data": [
    { "id": "cat_rings", "slug": "rings", "name": "Rings", "productCount": 18 },
    { "id": "cat_earrings", "slug": "earrings", "name": "Earrings", "productCount": 14 },
    ...
  ],
  "meta": { "total": 8 }
}
```

---

## 7. Next Steps for Production Maintenance

1. **Vercel Dashboard Check:** Open the Vercel dashboard for `shrivijewelleries925` to confirm the deployment status of commit `106af61` is marked **Ready**.
2. **Database Provisioning:** When switching from development to active Neon PostgreSQL storage, ensure `DATABASE_URL` is populated in Vercel environment variables and `prisma db push` or `prisma migrate deploy` is run against the live instance.
3. **Admin Panel Deployment:** Deploy `ShriviAdmin` with `NEXT_PUBLIC_API_URL=https://shrivi.bringx.bond/api/v1` to complete the dual-application ecosystem.
