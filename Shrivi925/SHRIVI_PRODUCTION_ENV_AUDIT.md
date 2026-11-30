# SHRIVI: PRODUCTION ENVIRONMENT VARIABLE AUDIT & CONFIGURATION GUIDE

**Project:** SHRIVI by Riddhi Jewellers  
**Application Directory:** `Shrivi925`  
**Repository:** `urdnse/ClientsDemo`  
**Branch:** `main`  
**Latest Deployed Commit:** `bd43572`  
**Hosting Platform:** Vercel (Project: `shrivijewelleries925`)  
**Audit Type:** Read-Only Codebase & Implementation Inspection

---

## 1. Executive Summary

This audit was conducted to identify every environment variable required by the current production codebase of `Shrivi925` after observing that the Vercel project currently has **No Environment Variables Added**.

Every file in the codebase was inspected—including API route handlers, server database adapters, authentication utilities, payment services, client SDKs, and Prisma ORM configuration. This report is based strictly on the actual code implementation rather than static documentation or `.env.example` templates.

### High-Level Findings:
1. **Critical Missing Persistence Configuration:** `DATABASE_URL` is completely missing from Vercel. In production (`NODE_ENV=production`), `src/server/db/database.ts` deliberately halts with `DATABASE_URL_MISSING` whenever an API route attempts to read or write data.
2. **Critical Missing Token Security Key:** `JWT_SECRET` is missing. Authentication calls (`/api/v1/auth/login`) will throw a runtime error in production unless a secure key of at least 32 characters is configured.
3. **Razorpay Variable Naming Resolved:** The code in `src/server/services/paymentService.ts` natively supports **both** standard Razorpay naming (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`) and generic naming (`PAYMENT_GATEWAY_KEY_ID`, `PAYMENT_GATEWAY_KEY_SECRET`), prioritizing `RAZORPAY_*`.
4. **Cloudinary Status:** **Not implemented in code.** `CLOUDINARY_*` variables are not referenced anywhere in the TypeScript codebase or `package.json`. No image upload routes exist.
5. **Admin Secret Key Status:** `ADMIN_SECRET_KEY` is present in documentation and `.env.example`, but **not referenced in actual application code**. Admin authorization is implemented entirely through Bearer JWT tokens containing `role: "ADMIN"`.

---

## 2. Complete Environment Variable Checklist

| Variable Name | Required in Production | Is Secret | Provider / Service | Environment Scope | Primary Purpose |
| :--- | :---: | :---: | :--- | :--- | :--- |
| `DATABASE_URL` | **YES (Critical)** | **YES** | Neon PostgreSQL | Production, Preview, Dev | Database connection & persistence |
| `JWT_SECRET` | **YES (Critical)** | **YES** | Store Engineering | Production, Preview, Dev | Cryptographic signing for session JWTs |
| `RAZORPAY_KEY_ID` | **YES (For Live Pay)**| No | Razorpay Dashboard | Production (Live), Preview (Test) | Merchant public identifier |
| `RAZORPAY_KEY_SECRET` | **YES (For Live Pay)**| **YES** | Razorpay Dashboard | Production (Live), Preview (Test) | Server-side signature verification |
| `RAZORPAY_WEBHOOK_SECRET`| Optional / Recommended| **YES** | Razorpay Dashboard | Production, Preview | Webhook signature verification |
| `NEXT_PUBLIC_API_URL` | Optional (Storefront) / Required (Admin)| No | Vercel Deployment | Production, Preview, Dev | REST API endpoint base URL |
| `NEXT_PUBLIC_SITE_NAME`| Optional | No | Storefront Config | Production, Preview, Dev | Brand name fallback (`SHRIVI`) |
| `NEXT_PUBLIC_CURRENCY` | Optional | No | Storefront Config | Production, Preview, Dev | Currency code (`INR`) |

---

## 3. In-Depth Variable Inspection & Code Proof

### A. Database Connection: `DATABASE_URL`
- **File Reference:** `Shrivi925/prisma/schema.prisma:10` and `Shrivi925/src/server/db/database.ts:25-33`
- **Code Implementation:**
  ```typescript
  public verifyDatabaseConfig(): void {
    const url = process.env.DATABASE_URL;
    if (!url || url.trim() === "" || url.includes("user:password@localhost")) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "DATABASE_URL_MISSING: Neon PostgreSQL connection string is required for production persistence. " +
          "In-memory fallbacks are prohibited in production to prevent data loss."
        );
      }
    }
  }
  ```
- **Analysis:**
  - In production, calling any database operation (`getUserByEmail`, `getAllProducts`, `saveProduct`, `createOrder`, etc.) invokes `verifyDatabaseConfig()`.
  - When `DATABASE_URL` is omitted on Vercel, the application explicitly refuses to run in-memory fallbacks to prevent customer data loss, returning a 500 error with the `DATABASE_URL_MISSING` message.
- **Provider:** Neon PostgreSQL.
- **Expected Format:**
  `postgresql://[user]:[password]@[endpoint]-pooler.[region].neon.tech/[dbname]?sslmode=require`

---

### B. Authentication Secret: `JWT_SECRET`
- **File Reference:** `Shrivi925/src/server/auth/tokens.ts:12-31`
- **Code Implementation:**
  ```typescript
  function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.trim() === "") {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "CRITICAL SECURITY CONFIGURATION ERROR: 'JWT_SECRET' environment variable is missing. " +
          "A secure, random secret key (minimum 32 characters) must be configured in production."
        );
      }
      return "dev_only_insecure_shrivi_jwt_secret_not_for_production_use_2026";
    }

    if (secret.length < 32 && process.env.NODE_ENV === "production") {
      throw new Error(
        "INSECURE_SECRET: 'JWT_SECRET' must be at least 32 characters long in production."
      );
    }

    return secret;
  }
  ```
- **Analysis:**
  - Token signing uses native Node `crypto.createHmac("sha256", secret)`.
  - In production, if `JWT_SECRET` is unset or shorter than 32 characters, it halts immediately with an explicit security configuration error.
  - In non-production environments, it falls back to `"dev_only_insecure_shrivi_jwt_secret_not_for_production_use_2026"`.
- **Generation Method:** Generate a high-entropy 64-character secret via:
  ```bash
  openssl rand -hex 32
  ```

---

### C. Payment Gateway: Razorpay Credentials & Variable Resolution
- **File Reference:** `Shrivi925/src/server/services/paymentService.ts:24-35`
- **Code Implementation:**
  ```typescript
  private static getKeyId(): string {
    return process.env.RAZORPAY_KEY_ID || process.env.PAYMENT_GATEWAY_KEY_ID || "";
  }

  private static getKeySecret(): string {
    return process.env.RAZORPAY_KEY_SECRET || process.env.PAYMENT_GATEWAY_KEY_SECRET || "";
  }

  private static getWebhookSecret(): string {
    return process.env.RAZORPAY_WEBHOOK_SECRET || "";
  }
  ```
- **Naming Resolution:**
  - **Key ID:** The application checks `RAZORPAY_KEY_ID` first, then `PAYMENT_GATEWAY_KEY_ID`. Either variable works, but `RAZORPAY_KEY_ID` is the primary standard.
  - **Key Secret:** The application checks `RAZORPAY_KEY_SECRET` first, then `PAYMENT_GATEWAY_KEY_SECRET`. Either variable works, but `RAZORPAY_KEY_SECRET` is the primary standard.
  - **Webhook Secret:** Only `RAZORPAY_WEBHOOK_SECRET` is checked.
- **Fallback & Production Safety:**
  - If `keyId` or `keySecret` is missing or equal to `"rzp_live_placeholder"` / `"rzp_secret_server_only_key"`:
    - Order creation returns `isMockPendingConfig: true` with message: *"Razorpay credentials not yet configured by store owner. Live payment gateway pending merchant activation."*
    - Verification in production (`NODE_ENV === "production"`) returns: *"Payment verification failed: Razorpay Key Secret is unconfigured on the server."*
    - Non-production environments allow mock verification marked as `DEV_VERIFIED`.

---

### D. Cloudinary Credentials Investigation
- **Code Inspection:** Searched entire repository for `CLOUDINARY` or `cloudinary`.
- **Findings:**
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` appear **only** in documentation (`SHRIVI_FINAL_PRODUCTION_VERIFICATION.md`) as a recommended future feature for admin uploads.
  - No Cloudinary packages (`cloudinary`, `next-cloudinary`) exist in `package.json`.
  - No file upload endpoints exist under `/api/v1/`.
  - Product images are loaded via local static paths (`/images/demo/...`) or approved remote CDNs configured in `next.config.ts` (`images.unsplash.com`, `images.pexels.com`, `lh3.googleusercontent.com`).
- **Conclusion:** **Cloudinary credentials are NOT required** by the current production build.

---

### E. Admin Secret Key Investigation
- **Code Inspection:** Searched codebase for `ADMIN_SECRET_KEY`.
- **Findings:**
  - Present in `.env.example` (`ADMIN_SECRET_KEY=shrivi_admin_secret_guard_key_2026`) and architecture documentation.
  - **Not referenced anywhere in the actual application code.**
  - Admin access control is implemented via `src/server/middleware/auth.ts`:
    ```typescript
    export function authenticateRequest(request: Request): AuthenticatedUser | null
    export function requireRole(user: AuthenticatedUser | null, allowedRoles: UserRole[]): boolean
    ```
  - All admin endpoints (`/api/v1/customers`, `/api/v1/inventory`, product creation/deletion) require a valid Bearer JWT token with `role: "ADMIN"`.
- **Conclusion:** `ADMIN_SECRET_KEY` is an orphaned configuration key and is **not required**.

---

### F. API URL Configuration: `NEXT_PUBLIC_API_URL`
- **File Reference:** `Shrivi925/src/lib/api-client.ts:9-14`
- **Code Implementation:**
  ```typescript
  const API_BASE =
    process.env.NEXT_PUBLIC_API_URL ||
    (typeof window !== "undefined"
      ? `${window.location.origin}/api/v1`
      : "http://localhost:3000/api/v1");
  ```
- **Analysis:**
  - On the client browser, if `NEXT_PUBLIC_API_URL` is unset, it automatically derives the origin: `${window.location.origin}/api/v1` (i.e. `https://shrivi.bringx.bond/api/v1`).
  - Therefore, the storefront functions in the browser even without this variable.
  - However, for the separate `ShriviAdmin` panel (or mobile apps), `NEXT_PUBLIC_API_URL=https://shrivi.bringx.bond/api/v1` must be explicitly configured so it targets the unified backend.

---

## 4. Insecure Fallbacks & Security Audit Findings

> [!WARNING]
> ### 1. Hardcoded Insecure JWT Secret in Development
> In `src/server/auth/tokens.ts`:
> ```typescript
> return "dev_only_insecure_shrivi_jwt_secret_not_for_production_use_2026";
> ```
> In Vercel Preview deployments or any environment where `NODE_ENV` is not strictly `"production"`, omitting `JWT_SECRET` allows tokens to be signed and decoded with this publicly visible hardcoded key.  
> **Remediation:** Configure `JWT_SECRET` across **all** Vercel environments (Production, Preview, and Development).

> [!IMPORTANT]
> ### 2. Hardcoded Admin Seed Password Hash in Repository
> In `prisma/seed.ts:16`:
> ```typescript
> const adminPasswordHash = "c2NyeXB0$16384$8$1$c2hyaXZpX3NhbHQ$f1e2d3c4b5a697887766554433221100aabbccddeeff";
> ```
> This static hash is used by the seed script for `admin@shrivi.com`. Once the database is populated, the production store administrator must immediately change the password through the admin portal or API.

---

## 5. Safe Instructions for Obtaining & Configuring Each Value

### Step 1: Obtain Neon PostgreSQL Connection String (`DATABASE_URL`)
1. Log in to your [Neon Console](https://console.neon.tech/).
2. Select your project: `shrivi-production` (or create a new project in your preferred region, e.g. `ap-southeast-1` or `eu-central-1`).
3. Under **Dashboard** -> **Connection Details**, ensure **Pooled connection** is toggled ON (recommended for Next.js serverless functions).
4. Copy the connection string. It will look like:
   ```text
   postgresql://shrivi_user:[PASSWORD]@ep-solitary-voice-123456-pooler.ap-southeast-1.neon.tech/neondb?sslmode=require
   ```
5. Add to Vercel as `DATABASE_URL`.

### Step 2: Generate Secure JWT Secret (`JWT_SECRET`)
1. In your local terminal, generate a random 32-byte hexadecimal string:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. Copy the resulting 64-character string.
3. Add to Vercel as `JWT_SECRET`.

### Step 3: Obtain Razorpay Merchant Keys (`RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`)
1. Log in to the [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Navigate to **Account & Settings** -> **API Keys**.
3. For live production transactions:
   - Ensure the account is in **Live Mode**.
   - Generate or copy your live Key ID (`rzp_live_...`) and Key Secret.
   - Add to Vercel Production environment as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
4. For staging/testing (Preview environment):
   - Switch to **Test Mode**.
   - Copy test Key ID (`rzp_test_...`) and test Key Secret.
   - Add to Vercel Preview/Development environment.

### Step 4: Configure Razorpay Webhook Secret (`RAZORPAY_WEBHOOK_SECRET`)
1. In the Razorpay Dashboard, go to **Account & Settings** -> **Webhooks**.
2. Click **Add New Webhook**:
   - **Webhook URL:** `https://shrivi.bringx.bond/api/v1/payments/webhook`
   - **Secret:** Generate a random string (e.g., `openssl rand -hex 16`).
   - **Active Events:** Select `payment.captured` and `payment.failed`.
3. Add this secret to Vercel as `RAZORPAY_WEBHOOK_SECRET`.

### Step 5: Add Variables in Vercel Project Settings
1. Open the Vercel Dashboard for project `shrivijewelleries925`.
2. Go to **Settings** -> **Environment Variables**.
3. Add each of the variables below:

```env
# Mandatory Database & Security
DATABASE_URL=postgresql://[user]:[password]@[host]-pooler.[region].neon.tech/neondb?sslmode=require
JWT_SECRET=[your_generated_64_character_hex_secret]

# Mandatory for Live Payments
RAZORPAY_KEY_ID=rzp_live_[your_live_key_id]
RAZORPAY_KEY_SECRET=[your_live_key_secret]

# Recommended Webhook Guard
RAZORPAY_WEBHOOK_SECRET=[your_webhook_secret]

# Public Client Configuration
NEXT_PUBLIC_API_URL=https://shrivi.bringx.bond/api/v1
NEXT_PUBLIC_SITE_NAME="SHRIVI by Riddhi Jewellers"
NEXT_PUBLIC_CURRENCY=INR
```
4. Check the boxes for **Production**, **Preview**, and **Development** as appropriate.
5. Click **Save**, then trigger a **Redeploy** of the latest commit (`bd43572`) in Vercel to inject the environment variables into the serverless runtime.
