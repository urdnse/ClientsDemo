# SHRIVI LUXURY JEWELLERY: API-FIRST ARCHITECTURE SPECIFICATION
## Version 1.0 (Production Release Architecture)

---

## 1. Executive Architecture Decision

The SHRIVI luxury jewellery e-commerce platform is established as an **API-first architecture** powered by a single, high-performance, shared backend and database layer serving both:
1. **Customer-Facing Web Storefront** (`Shrivi925`)
2. **Store Management Admin Panel** (`ShriviAdmin`)
3. **Future Native Mobile Applications** (e.g., Authorized BringX Android Client)

```mermaid
flowchart TD
    subgraph Clients["Frontend Clients (Decoupled & Independent)"]
        Storefront["Customer Storefront\n(Shrivi925 Web)"]
        AdminPanel["Admin Portal\n(ShriviAdmin Web)"]
        MobileApp["Future Mobile App\n(BringX Android Client)"]
    end

    subgraph Gateway["Secure API Gateway & Versioning"]
        V1["REST API /api/v1/\n(CORS, RBAC & Security Middleware)"]
    end

    subgraph Backend["Shared Server Backend & Business Logic"]
        AuthService["Auth & RBAC Service\n(HMAC-SHA256 JWT)"]
        ProductService["Product & Catalog Service\n(Categories, Specs, Hallmarking)"]
        InventoryService["Inventory & Stock Service\n(Atomic Decrement, Low Stock Alerts)"]
        OrderService["Order & Checkout Service\n(Lifecycle, Invoicing, Couriers)"]
        CouponService["Coupon & Promotion Service\n(SHRIVI200, Validation Rules)"]
        PaymentService["Payment Gateway Service\n(Server-Side Secrets Only)"]
    end

    subgraph Data["Centralized Server-Side Database"]
        DB[(Server Database Layer\nUsers, Products, Orders, Customers)]
    end

    Storefront -->|REST /api/v1/| V1
    AdminPanel -->|REST /api/v1/ + Bearer Token| V1
    MobileApp -->|REST /api/v1/ + Bearer Token| V1

    V1 --> AuthService
    V1 --> ProductService
    V1 --> InventoryService
    V1 --> OrderService
    V1 --> CouponService
    V1 --> PaymentService

    AuthService --> DB
    ProductService --> DB
    InventoryService --> DB
    OrderService --> DB
    CouponService --> DB
    PaymentService --> DB
```

---

## 2. Core Architectural Principles

1. **Independent Frontend Applications**:
   - The Storefront (`Shrivi925`) and the Admin Panel (`ShriviAdmin`) maintain separate repositories/subtrees, independent routing, and isolated UI bundles. Neither depends directly on the other's internal component files.

2. **Single Shared Backend & Centralized Logic**:
   - All product catalogs, stock management, order state machines, customer directories, coupon eligibility, and payment validations reside exclusively in server-side services (`src/server/services/`). No business calculations are duplicated across client frontends.

3. **Versioned REST API Structure (`/api/v1/`)**:
   - Every API interaction occurs through explicit, versioned endpoints (`/api/v1/products`, `/api/v1/orders`, etc.). This protects backward compatibility when future mobile applications or API extensions are deployed.

4. **Exclusively Server-Side Database Access**:
   - Client applications never access the database directly. All database reads and writes execute in secure server runtimes with atomic transactions.

5. **Server-Side Authentication & Role-Based Authorization (RBAC)**:
   - Stateless HMAC SHA-256 tokens (`Bearer <token>`) verify client identity on every privileged operation:
     - `admin`: Full access to product creation/deletion, order dispatch, inventory adjustments, and customer records.
     - `staff`: Access to inventory adjustments, product editing, and order fulfillment.
     - `customer`: Access to personal order history and profile details.

6. **Absolute Secret & Credential Isolation**:
   - Payment gateway private keys (`PAYMENT_GATEWAY_KEY_SECRET`, `RAZORPAY_KEY_SECRET`), database connection strings, and JWT signing secrets are strictly server-side environment variables. None carry the `NEXT_PUBLIC_` prefix.

7. **Zero Scope Expansion & Single-Business Focus**:
   - The system is architected strictly for SHRIVI by Riddhi Jewellers.
   - Multi-tenancy, BringX Business ID, BringX Connect API, OTP onboarding, and external merchant abstractions have been intentionally omitted to protect the committed delivery timeline.

---

## 3. Versioned REST API Endpoint Reference (`/api/v1/`)

| Method | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | System status, API version, and supported client types |
| `POST` | `/api/v1/auth/login` | Public | Authenticates credentials; returns user profile and JWT |
| `GET` | `/api/v1/auth/me` | Bearer Token | Returns current authenticated user and role |
| `GET` | `/api/v1/products` | Public | Lists products with category, search, and pagination |
| `POST` | `/api/v1/products` | `admin`, `staff` | Creates a new fine jewellery piece with full specifications |
| `GET` | `/api/v1/products/[id]` | Public | Fetches detailed product information by ID or slug |
| `PUT` | `/api/v1/products/[id]` | `admin`, `staff` | Updates product attributes, pricing, or specifications |
| `DELETE` | `/api/v1/products/[id]` | `admin` | Deletes a product from the catalog |
| `GET` | `/api/v1/categories` | Public | Returns all active category collections |
| `GET` | `/api/v1/inventory` | `admin`, `staff` | Retrieves stock ledger, low-stock alerts, and statistics |
| `POST` | `/api/v1/inventory` | `admin`, `staff` | Adjusts physical stock quantity for a given SKU |
| `GET` | `/api/v1/orders` | Authenticated | Lists all orders (admin/staff) or user-owned orders |
| `POST` | `/api/v1/orders` | Public / Customer | Atomic checkout; decrements stock and applies coupons |
| `GET` | `/api/v1/orders/[id]` | Authenticated | Retrieves complete order manifest and tracking |
| `PATCH` | `/api/v1/orders/[id]` | `admin`, `staff` | Updates order lifecycle status and courier tracking info |
| `GET` | `/api/v1/customers` | `admin` | Customer directory, order counts, and lifetime spend |
| `GET` | `/api/v1/coupons` | Public | Lists active promotional campaigns |
| `POST` | `/api/v1/coupons/validate` | Public | Validates coupon code against cart subtotal |
| `POST` | `/api/v1/payments/create-intent` | Public / Customer | Initializes payment intent with secure server token |
| `POST` | `/api/v1/payments/verify` | Public / Customer | Verifies payment transaction and confirms order |

---

## 4. Uniform JSON Response Specification

All `/api/v1/` endpoints return a consistent JSON envelope:

### Successful Response Format
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": { ... },
  "meta": {
    "total": 48,
    "page": 1,
    "limit": 50
  }
}
```

### Error Response Format
```json
{
  "success": false,
  "error": "Insufficient stock for 'Classic Solitaire Silver Ring'. Available: 2, Requested: 5"
}
```

---

## 5. Environment Variables & Secret Separation

```ini
# ==============================================================================
# 1. CLIENT-SAFE PUBLIC CONFIGURATION (Accessible in browser & mobile apps)
# ==============================================================================
NEXT_PUBLIC_API_URL=https://shrivi.bringx.bond/api/v1
NEXT_PUBLIC_SITE_NAME="SHRIVI by Riddhi Jewellers"
NEXT_PUBLIC_CURRENCY=INR

# ==============================================================================
# 2. SERVER-ONLY SECRETS (NEVER EXPOSED TO CLIENT BUNDLES OR BROWSER)
# ==============================================================================
JWT_SECRET=shrivi_production_jwt_signing_secret_key_925_sterling_silver
DATABASE_URL=postgresql://user:password@localhost:5432/shrivi_db
PAYMENT_GATEWAY_KEY_ID=rzp_live_placeholder
PAYMENT_GATEWAY_KEY_SECRET=rzp_secret_server_only_key
ADMIN_SECRET_KEY=shrivi_admin_secret_guard_key_2026
```

---

## 6. Future BringX Android Application Compatibility

Because the backend is strictly decoupled via standard REST + JSON contracts:
1. An Android application built with Jetpack Compose / Kotlin can immediately integrate with `https://shrivi.bringx.bond/api/v1/` using Retrofit or Ktor.
2. The Android client sends the standard header:
   ```http
   Authorization: Bearer <jwt_token>
   Content-Type: application/json
   X-Client-Type: bringx-android-app
   ```
3. All business rules (stock deduction, coupon discount arithmetic, order status progression, and payment verification) execute identically without changing a single line of backend code.

---

## 7. Verification & Production Build Status

Both applications were compiled and validated in production mode:
* **Storefront & Unified API (`Shrivi925`)**: **86 routes** prerendered / compiled cleanly with **Exit Code 0** (`14 dynamic /api/v1/ routes`, `72 static/SSG pages`).
* **Admin Panel (`ShriviAdmin`)**: **17 routes** prerendered / compiled cleanly with **Exit Code 0**.
