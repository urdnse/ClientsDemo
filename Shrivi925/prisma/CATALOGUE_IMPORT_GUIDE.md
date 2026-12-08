# SHRIVI Real Product Catalogue Import & Cloudinary Workflow

This guide documents the verified procedure for uploading client-supplied product photography to Cloudinary and safely importing the real SHRIVI catalogue without overwriting or deleting seeded demo SKUs (`SHR-*-001` through `SHR-*-026`).

---

## 1. Configuring Cloudinary Locally

1. Obtain real Cloudinary API credentials from your Cloudinary Console (`Cloud Name`, `API Key`, `API Secret`).
2. Add only non-production / designated Cloudinary credentials to `.env.local` in the storefront backend root (`Shrivi925`):
   - `CLOUDINARY_CLOUD_NAME=<your-cloud-name>`
   - `CLOUDINARY_API_KEY=<your-api-key>`
   - `CLOUDINARY_API_SECRET=<your-api-secret>`
3. Keep `CLOUDINARY_API_SECRET` strictly server-side (`.env.local` or host secret manager); never place it in `NEXT_PUBLIC_*` variables or frontend code.
4. Confirm server readiness in `shrivi-admin` -> **Settings** (`/settings`), where **Cloudinary Media Uploads** calls `getConfiguredCloudinaryCloudName()` / `isCloudinaryConfigured()` and displays `Ready` once configured.

---

## 2. Uploading Product Photographs via Signed Upload

SHRIVI restricts admin uploads to authenticated admins with `products:write` (for `shrivi/products`) or `categories:write` (for `shrivi/categories`), accepting **JPEG, JPG, PNG, and WebP** up to **5 MB**.

1. Sign in to `shrivi-admin` (`http://localhost:3001`) as an authorized admin user.
2. Open **Products -> New Product** (`/products/new`) or any product editor (`/products/[id]`) to use the `CloudinaryImageUpload` widget (`folder="shrivi/products"`).
3. Behind the scenes, the upload executes three verified steps:
   - **Step A (`POST /api/admin/uploads/sign` -> `/api/v1/uploads/sign`)**: Validates admin auth, folder allowlist (`shrivi/products`), MIME type, and file size (`<= 5 MB`), returning a 300-second SHA-1 `signature`, `timestamp`, `apiKey`, `uploadUrl`, and HMAC-SHA256 `uploadGrantToken`.
   - **Step B (Direct XHR to Cloudinary)**: Browser uploads the image binary directly to `https://api.cloudinary.com/v1_1/<cloud_name>/image/upload`.
   - **Step C (`POST /api/admin/uploads/verify` -> `/api/v1/uploads/verify`)**: Backend checks `uploadGrantToken`, confirms `resource_type === "image"`, allowed format (`jpg|jpeg|png|webp`), byte size, folder prefix (`shrivi/products/`), SHA-1 asset signature (`public_id` + `version`), and validates the `https://res.cloudinary.com/<cloud_name>/image/upload/...` URL before returning `verified: true` and `url`.

---

## 3. Connecting Verified URLs to Client Catalogue SKUs

1. Copy [catalogue-template.json](./catalogue-template.json) to a working file (e.g., `client-catalogue.json`).
2. Fill in client-verified values under `"products"`:
   - Assign fresh SKUs (`SHR-RIN-101`, `SHR-EAR-101`, etc.) — **never reuse** seeded demo SKUs (`SHR-*-001`..`026`) or `/images/demo/` paths.
   - Paste the verified `https://res.cloudinary.com/...` URLs into `image` (mandatory primary shot), optional `secondaryImage` (card hover view), and `gallery` (PDP carousel images).
   - Keep `"status": "DRAFT"` initially if you want to review items inside Admin before publishing them on the customer storefront.

---

## 4. Dry-Run Validation & Preview Before Live Import

Run against the isolated local QA database (`127.0.0.1:5432/shrivi_qa_test`) first:

```bash
# 1. Inspect existing demo vs client SKUs in QA DB (read-only)
node --env-file=.env.local prisma/import-catalogue.ts --list-demo

# 2. Validate client JSON strictly with Cloudinary enforcement (zero DB writes)
node --env-file=.env.local prisma/import-catalogue.ts --file=path/to/client-catalogue.json --dry-run --require-cloudinary
```

Confirm `--dry-run` reports:
- `validatedCount` matches your SKU count
- `toCreateSkus` lists new client SKUs cleanly with zero slug collisions or template placeholders
- `demoProductsWillBeModified: []`

---

## 5. Safe Import & Post-Approval Demo Archiving Procedure

Only after `--dry-run --require-cloudinary` passes cleanly and you have explicit approval:

```bash
# 1. Import client SKUs into local QA database cleanly inside a transaction
node --env-file=.env.local prisma/import-catalogue.ts --file=path/to/client-catalogue.json --require-cloudinary

# 2. Review imported items in storefront + shrivi-admin, flip DRAFT -> ACTIVE as ready

# 3. Preview demo archiving (requires >= 1 ACTIVE client product first)
node --env-file=.env.local prisma/import-catalogue.ts --deactivate-demo --dry-run

# 4. Safely archive the 26 demo SKUs (preserves Order & OrderItem foreign keys)
node --env-file=.env.local prisma/import-catalogue.ts --deactivate-demo --confirm-deactivate-demo
```

> **Note:** `--deactivate-demo` never deletes rows; it sets `status = ARCHIVED`, `isNewArrival = false`, and `isBestseller = false` while recalculating `Category.productCount`, preserving all historical `OrderItem` and `InventoryAdjustment` links.
