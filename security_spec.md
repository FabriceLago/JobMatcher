# Firestore Security Specification — Job Matcher Suisse

## Phase 1: Data Invariants & Access Matrix
1. **Global Default Deny**: Any unmatched path is denied (`allow read, write: if false;`).
2. **Strict Authentication & Verified Email**: All user reads and writes require `request.auth != null` AND `request.auth.token.email_verified == true`. Anonymous `demo-*` bypasses are completely eliminated.
3. **Tenant Isolation**: Users can only read/write documents inside `/users/{userId}` where `request.auth.uid == userId` and `isValidId(userId)`.
4. **Privilege & Billing Protection**:
   - Clients can NEVER write `role`, `isAdmin`, or `subscriptionPlan` on `/users/{userId}`.
   - `/admins/{adminId}` is completely locked (`allow read, write: if false;`).
   - `/users/{userId}/invoices/{invoiceId}` is read-only for the owner (`allow get, list: if isVerifiedOwner(userId); allow create, update, delete: if false;`) so users cannot forge CHF payment receipts.
5. **Immutable Ownership & Timestamps**: `uid`, `userId`, and `createdAt` cannot be modified after creation.
6. **Strict Schema & Bounds**: Every document enforces `.keys().hasAll(...)`, `.keys().hasOnly(...)`, data types, numeric ranges (`0 <= matchScore <= 100`, `0 <= activityRateMin <= 100`), enums (`status`, `nationalityStatus`, `jobLanguage`), and string/list size limits.
7. **Startup Connection Check**: Only `/test/connection` permits `allow get: if true;` (list and write denied; wildcard `/test/{docId}` removed).

## Phase 2: Dirty Dozen Attack Payloads (Must All Fail)
1. **Unauthenticated Demo Bypass**: Anonymous read/write on `/users/demo-user-lausanne` -> DENY.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creating `/users/{uid}` -> DENY.
3. **Cross-Tenant Read/Write**: User A reading or modifying `/users/userB/jobs/job1` -> DENY.
4. **Role Self-Escalation**: User A creating/updating `/users/userA` with `{ role: 'admin', isAdmin: true }` -> DENY.
5. **Free Plan Self-Upgrade**: User A writing `{ subscriptionPlan: 'pro_lausanne' }` to `/users/userA` -> DENY.
6. **Admin Registry Tampering**: User A creating `/admins/userA` -> DENY.
7. **Forged Invoice Creation**: User A creating `/users/userA/invoices/fake-inv` -> DENY.
8. **Ownership Hijacking**: User A updating `/users/userA/jobs/job1` with `{ userId: 'userB' }` -> DENY.
9. **Immutable Creation Date Tampering**: User A modifying `createdAt` on `/users/userA` -> DENY.
10. **Oversized String / DoS Payload**: User A writing a 50,000-char `title` to `/users/userA/jobs/job1` -> DENY.
11. **Invalid Enum Status**: User A writing `{ status: 'hacked_status' }` to `/users/userA/jobs/job1` -> DENY.
12. **Wildcard Test Collection Listing**: Anonymous `list` on `/test` or `get` on `/test/otherDoc` -> DENY.
