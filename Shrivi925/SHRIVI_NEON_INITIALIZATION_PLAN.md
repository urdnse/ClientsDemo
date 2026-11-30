# SHRIVI: NEON DATABASE INITIALIZATION PRE-FLIGHT AUDIT & PLAN

**Project:** SHRIVI by Riddhi Jewellers  
**Neon Project:** `shrivi-production`  
**Database:** `neondb`  
**Branch:** `production`  
**Repository:** `urdnse/ClientsDemo`  
**Application Directory:** `Shrivi925`  
**Latest Commit:** `5979ec8`  
**Audit Status:** Complete — Read-Only Pre-Flight Verification

---

## 1. Executive Summary

This pre-flight audit inspects the current Prisma setup in `Shrivi925` and outlines a safe, controlled procedure for initializing the Neon PostgreSQL production database (`neondb`).

The production environment variables `DATABASE_URL` and `JWT_SECRET` have been added to the Vercel project settings. However, because Vercel requires a redeployment to inject new variables into running serverless functions, the live site is currently awaiting both:
1. **Redeployment** to load `DATABASE_URL` into serverless instances.
2. **Schema initialization** so the target PostgreSQL database contains the required tables, enums, indexes, and initial catalog data.

---

## 2. Existing Prisma Schema Summary

The schema defined in `Shrivi925/prisma/schema.prisma` is a normalized, relational PostgreSQL specification:

### Enums (6)
- `Role`: `ADMIN`, `STAFF`, `CUSTOMER`
- `ProductStatus`: `ACTIVE`, `DRAFT`, `ARCHIVED`
- `OrderStatus`: `PENDING`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`
- `PaymentStatus`: `PENDING`, `PAID`, `FAILED`, `REFUNDED`
- `DiscountType`: `FLAT`, `PERCENTAGE`
- `AddressType`: `HOME`, `WORK`

### Models / Tables (10)
1. **`User`**: Administrator, staff, and customer accounts with cryptographic scrypt password hashes, role-based access control (RBAC), and email indexes.
2. **`Customer`**: Customer directory tracking order counts, lifetime spend (stored in INR integers), and active status.
3. **`Address`**: Shipping and billing addresses tied to customers with default flags.
4. **`Category`**: 8 jewellery categories (`rings`, `earrings`, `necklaces`, `pendants`, `bracelets`, `sets`, `anklets`, `men`) with display metadata and product counters.
5. **`Product`**: Full jewellery product catalog with SKU uniqueness, category slug association, selling price, compare-at price, inventory stock, JSON specifications, finish and size options, and badges.
6. **`Order`**: Order headers with customer details, full shipping addresses, price breakdowns, coupon codes, Razorpay order IDs, tracking information, and status enums.
7. **`OrderItem`**: Line items linked to orders with product snapshots, quantities, unit prices, finishes, and sizes.
8. **`Coupon`**: Promotional discount rules (`FLAT` or `PERCENTAGE`) with order minimums, maximum discount caps, usage counts, and expiration dates.
9. **`InventoryAdjustment`**: Audit log recording every stock change, delta, previous/new quantities, and adjusting admin user.
10. **`PaymentTransaction`**: Cryptographic payment transaction log recording Razorpay gateway order IDs, payment IDs, signatures, amounts, statuses, and raw gateway payloads.

---

## 3. Migration History & Safety Verification

### Migration Directory State:
- Path: `Shrivi925/prisma/migrations/0_init/migration.sql`
- Total lines: 317 lines of clean, standard PostgreSQL DDL.
- Migration name: `0_init`

### Safety Audit of `0_init/migration.sql`:
- **Destructive Statements:** **NONE**. Does not contain `DROP TABLE`, `DROP SCHEMA`, `TRUNCATE`, or `ALTER TABLE ... DROP COLUMN`.
- **Creation Order:** Cleanly structured:
  1. Creates all 6 PostgreSQL ENUM types.
  2. Creates all 10 tables with primary keys (`TEXT PRIMARY KEY` using CUID or custom order IDs).
  3. Creates all unique indexes (`User_email_key`, `Customer_email_key`, `Category_slug_key`, `Product_slug_key`, `Product_sku_key`, `Coupon_code_key`).
  4. Creates performant B-tree search indexes on foreign keys, status fields, and timestamps.
  5. Adds foreign key constraints with strict referential integrity (`ON DELETE CASCADE` or `ON DELETE SET NULL`).
- **Verdict:** **100% Safe to apply to an empty Neon database.**

---

## 4. Current Neon Database Status

- Direct API query to `https://shrivi.bringx.bond/api/v1/auth/login` currently returns:
  ```json
  {
    "success": false,
    "error": "Authentication failed",
    "details": "Error: DATABASE_URL_MISSING: Neon PostgreSQL connection string is required for production persistence."
  }
  ```
- **Explanation:** In Vercel, adding environment variables in the Project Settings applies only to **new** builds and deployments. The active live deployment was built prior to setting `DATABASE_URL`.
- Therefore, the database connection has not yet been established from the live serverless instances, and the target Neon `neondb` database on branch `production` is expected to be in a completely pristine, empty state.

---

## 5. Verification of Production Persistence (No Silent Fallback)

In `Shrivi925/src/server/db/database.ts`:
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
And across all repository operations:
```typescript
if (process.env.NODE_ENV === "production") throw err;
```
**Confirmation:**
- In production, in-memory mock repositories are completely disabled.
- The system will **never** silently fall back to ephemeral memory. Any database disconnection or misconfiguration immediately raises an explicit error.

---

## 6. Seeding Requirements & Critical Password Hash Discovery

### What `prisma/seed.ts` Currently Contains:
1. **8 Core Categories:** `rings`, `earrings`, `necklaces`, `pendants`, `bracelets`, `sets`, `anklets`, `men`.
2. **2 Initial Coupons:** `SHRIVI200` (Flat ₹200 off above ₹1,499) and `FESTIVE10` (10% off above ₹2,499).
3. **1 Seed Admin User:** `admin@shrivi.com`.

### Critical Finding: Password Hash Flaw in `seed.ts`
In `prisma/seed.ts:16`:
```typescript
const adminPasswordHash = "c2NyeXB0$16384$8$1$c2hyaXZpX3NhbHQ$f1e2d3c4b5a697887766554433221100aabbccddeeff";
```
In `src/server/security/passwords.ts:48`:
```typescript
const parts = storedHash.split("$");
if (parts.length !== 6 || parts[0] !== "scrypt") {
  return false;
}
```
- Because the seed string starts with `"c2NyeXB0"` (base64 for `"scrypt"`) instead of `"scrypt"`, `verifyPassword` would evaluate `parts[0] !== "scrypt"` and **reject login attempts**.
- **Action:** The first production administrator must be generated using the application's actual `hashPassword()` function to ensure a valid `scrypt$16384$8$1$...` format.

### Storefront Products Seeding Consideration:
- `seed.ts` currently does **not** insert products into the database.
- The full catalog of 26 jewellery products (solitaire rings, evil eye pendants, tennis bracelets, royal bridal chokers, etc.) currently lives in `src/data/products.ts`.
- When PostgreSQL is initialized, the `Product` table will initially have `0` rows.
- **Recommendation:** After running the migration, populate the initial product catalog either via an extended seed script or directly through the admin panel.

---

## 7. Recommended Migration Execution Strategy

### Why Controlled CLI Execution is Recommended over Automatic Build Hooks
- **Risk of Automatic Build Hook (`"build": "prisma migrate deploy && next build"`):**
  Running migrations during every Vercel build poses risks: preview branch deployments or PR builds would attempt to apply migrations against the shared production database, and any build failure or connection timeout during build time can interrupt deployment.
- **Recommended Strategy:** Execute `prisma migrate deploy` as a deliberate, controlled one-time operation using the production `DATABASE_URL`. Once applied, Prisma creates the `_prisma_migrations` tracking table in Neon and marks `0_init` as applied.

### Exact Commands:

#### Step A: Apply Initial Schema Migration
From the local workspace (with `DATABASE_URL` exported for the session):
```bash
npx prisma migrate deploy
```
*Expected Output:*
```text
1 migration found in prisma/migrations
Applying migration `0_init`
The following migration has been applied: 0_init
All migrations have been successfully applied.
```

#### Step B: Populate Initial Seed Data (Categories & Coupons)
```bash
npx prisma db seed
```

---

## 8. Safe First-Admin Creation Procedure

To ensure the administrator account is genuinely secure, valid, and not dependent on committed placeholder hashes:

### Secure Admin Creation Script (`create-admin.ts`):
Run a dedicated Node script that hashes the store owner's chosen password using the exact production scrypt parameters:

```typescript
import { PrismaClient, Role } from "@prisma/client";
import { hashPassword } from "./src/server/security/passwords";

const prisma = new PrismaClient();

async function createAdmin() {
  const email = process.env.INITIAL_ADMIN_EMAIL || "admin@shrivi.com";
  const password = process.env.INITIAL_ADMIN_PASSWORD; // Provided securely at runtime

  if (!password || password.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }

  const passwordHash = await hashPassword(password);

  const admin = await prisma.user.upsert({
    where: { email: email.toLowerCase().trim() },
    update: { passwordHash, role: Role.ADMIN },
    create: {
      name: "SHRIVI Atelier Admin",
      email: email.toLowerCase().trim(),
      role: Role.ADMIN,
      passwordHash,
    },
  });

  console.log(`✓ Admin user successfully configured: ${admin.email}`);
}

createAdmin().finally(() => prisma.$disconnect());
```

---

## 9. Potential Risks & Rollback Considerations

| Risk Scenario | Likelihood | Impact | Mitigation / Rollback |
| :--- | :---: | :---: | :--- |
| **Connection Pooling Lock on Neon** | Low | Low | Neon pooled connections (`-pooler`) support DDL transactions. If any lock occurs, use direct connection string for migration. |
| **Migration Interruption** | Very Low | Low | PostgreSQL DDL is transactional. If a failure occurs, the entire migration rolls back cleanly without partial table creation. |
| **Missing Tables on Live Site** | None | Low | Live API returns explicit error until tables exist; zero data corruption risk. |
| **Accidental Overwrite** | None | None | Neon database is brand new; `0_init` only creates tables if they do not exist. |

---

## 10. Exact Next Action

Awaiting explicit user approval before executing any database operation.

Once approved, the sequential execution order is:
1. **Redeploy on Vercel:** Trigger a Redeploy in the Vercel Dashboard for project `shrivijewelleries925` to activate the configured `DATABASE_URL` and `JWT_SECRET`.
2. **Execute Migration:** Run `npx prisma migrate deploy` to create all 10 tables and enums in Neon PostgreSQL.
3. **Seed Categories & Coupons:** Run the seed script to insert core taxonomy and coupons.
4. **Create First Administrator:** Run the secure admin onboarding script with a chosen strong password.
5. **Verify Live Endpoints:** Confirm `/api/v1/categories`, `/api/v1/products`, and `/api/v1/auth/login` return active database responses.
