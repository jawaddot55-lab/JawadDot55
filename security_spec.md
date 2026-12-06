# JawadDot55 Security Specification

## 1. Data Invariants

1. **Product Ownership & Integrity**: Every `products/{productId}` document must pass strict key allowlisting (`hasAll` + `hasOnly`), size-bounded strings, bounded `sizes` array (`<= 10`), and match `createdBy == request.auth.uid` on creation. On update, `createdBy` and `createdAt` are immutable, and `updatedAt` must equal `request.time`.
2. **Public Catalog Visibility Boundary**: Unauthenticated shoppers can only read/list `products` where `status == 'published'`. Draft products are visible only to their `createdBy` owner or a verified Store Admin (`jawaddot55@gmail.com` or `/admins/{uid}`).
3. **Order PII Isolation**: `orders/{orderId}` contains customer PII (`customerName`, `customerEmail`, `customerPhone`, `shippingAddress`, `postalCode`). Reads and list queries are strictly restricted to the `buyerId` (`resource.data.buyerId == request.auth.uid`) or verified Store Admin.
4. **Order Line Item Master Gate & Atomicity**: `orders/{orderId}/items/{itemId}` cannot be orphaned; creation requires `existsAfter` / `getAfter` verifying the parent `orders/{orderId}` document belongs to `request.auth.uid`, and reads verify parent ownership via `get()`.
5. **Terminal State Locking**: Orders in terminal states (`delivered`, `cancelled`) cannot be modified by buyers; buyers may only cancel an order while its status is `'confirmed'`, affecting only `['status', 'updatedAt']`.

## 2. Adversarial "Dirty Dozen" Payloads

1. **Shadow Field Injection on Product Create**: Payload includes `isOfficialVerified: true` alongside valid product fields -> Rejected by `hasOnly(...)`.
2. **Identity Spoofing on Product Create**: Signed-in user A submits `createdBy: "user_B"` -> Rejected by `incoming().createdBy == request.auth.uid`.
3. **Unverified Email Write**: User with `email_verified: false` tries to create a product -> Rejected by `isVerifiedUser()`.
4. **Oversized ID Poisoning**: Document path uses a 300-character `productId` -> Rejected by `isValidId(productId)`.
5. **Denial-of-Wallet 1MB String**: `title` or `description` exceeds max length -> Rejected by `isValidString(...)`.
6. **Price Tampering / Negative Cost**: `price: -50` or `stock: -1` -> Rejected by range validation.
7. **Unbounded Sizes Array / Non-Allowlisted Size**: `sizes` has 25 items or invalid type -> Rejected by `sizes.size() <= 10` and `.hasOnly(...)`.
8. **Timestamp Forgery**: Client sends `createdAt: Timestamp(2020-01-01)` -> Rejected by `incoming().createdAt == request.time`.
9. **Unauthorized Draft Scraping**: Anonymous or non-owner user queries `products` with `status == 'draft'` -> Rejected by `allow list`.
10. **PII Cross-Tenant Read**: Authenticated user B attempts `get(/orders/order_owned_by_A)` -> Rejected by `existing().buyerId == request.auth.uid`.
11. **Order Status Escalation by Buyer**: Buyer attempts to update own order status from `confirmed` to `delivered` or change `totalAmount` -> Rejected by `affectedKeys().hasOnly(['status', 'updatedAt'])` and `incoming().status == 'cancelled'`.
12. **Orphaned Order Item Write**: User tries to write to `/orders/nonexistent_order/items/item_1` -> Rejected by `existsAfter(...)` and `getAfter(...)`.
