# TOSHAL WATCHES — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Catalog Integrity (`/products/{productId}`)**: Public read-only storefront catalog; only verified store admins (`isAdmin()`) may create, update, or delete products. All numeric prices and stock quantities must be bounded non-negative numbers, and `images` must contain 1–6 bounded URL strings.
2. **Order PII Isolation & State Machine (`/orders/{orderId}`)**: Orders contain sensitive customer PII (`customerName`, `customerPhone`, `fullAddress`). Unauthenticated or customer callers can only `create` a new order strictly with `status == 'Pending'` and `createdAt == request.time`, and can NEVER `get`, `list`, `update`, or `delete` any order document. Only verified admins (`isAdmin()`) may read, list, update status, or delete orders.
3. **Showroom Appointment PII Isolation (`/appointments/{appointmentId}`)**: Appointments contain customer phone numbers and booking schedules. Callers may only `create` a new booking strictly with `status == 'Pending'`, valid `YYYY-MM-DD` date, and `createdAt == request.time`. Only verified admins (`isAdmin()`) may read, list, approve, reschedule, complete, or delete appointments.
4. **Store Settings Protection (`/settings/{settingId}`)**: Publicly readable via `get` (only `settingId == 'store'`); strictly writable by `isAdmin()`.
5. **Privilege Escalation Prevention (`/admins/{uid}`)**: Users can never self-assign admin status. Only existing verified admins (`isAdmin()`) can write `/admins/{uid}`. Admin check verifies `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: Request with `email: 'rahul7926963@gmail.com'` and `email_verified: false` attempting to list `/orders` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Product Create**: Admin payload with extra `isVerified: true` key -> `PERMISSION_DENIED` (`hasOnly` check).
3. **Non-Admin Product Price Tampering**: Non-admin user updating `/products/p1` `priceNpr: 1` -> `PERMISSION_DENIED`.
4. **Customer Order Status Bypass**: Order creation payload setting `status: 'Delivered'` instead of `'Pending'` -> `PERMISSION_DENIED`.
5. **Order PII Blanket Read**: Signed-in non-admin attempting `get` or `list` on `/orders` -> `PERMISSION_DENIED`.
6. **Appointment PII Scraping**: Signed-in non-admin attempting `list` on `/appointments` -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: Document ID containing 200 characters or illegal symbols (`../admin`) -> `PERMISSION_DENIED` (`isValidId`).
8. **Denial-of-Wallet Array Overflow**: Order creation with 50 items or 100KB `orderNotes` string -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Order or product creation with backdated `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
10. **Immutable `createdAt` Tampering**: Admin updating an order while modifying `createdAt` -> `PERMISSION_DENIED`.
11. **Self-Assigned Admin Escalation**: Regular user creating `/admins/{ownUid}` with `role: 'owner'` -> `PERMISSION_DENIED`.
12. **Terminal State Violation (Invalid Status Value)**: Updating order status to `'Free'` or non-enum string -> `PERMISSION_DENIED`.
