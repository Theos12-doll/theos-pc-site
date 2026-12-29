# THEOS PC Security Specification & Test Scenarios

## Core Data Invariants

1. **Zero Public PII**: `listingDrafts`, `marketplaceDeals`, `wtbEnquiries`, `wtsEnquiries`, `serviceRequests`, `productEnquiries`, `dealers`, `warranties`, `warrantyClaims`, `inventory`, `transactions`, `certifications`, and `auditLogs` can never be read or listed by unauthenticated users or non-admin users.
2. **Public Projection Isolation**: Public `products` never store `serialNumber`, `acquisitionCost`, `dealerPhone`, or profit margin fields. Public `certificateVerifications` allows exact-ID `get` only and omits private notes, customer references, and serial numbers.
3. **Consent & Status Enforcement**: `wtsEnquiries` requires `ownerConfirmed == true` and `inspectionAgreed == true` at creation. All public intake forms force `status == 'ENQUIRY RECEIVED'` and forbid setting `adminNotes`, `negotiatedPrice`, `diagnosis`, or `repairCost` on create.
4. **Verified Admin RBAC**: Admin access requires either `request.auth.token.email_verified == true` for a verified allowlisted admin email or an existing active `/admins/{uid}` document (legacy records with no active field remain active; explicit false denies access). Users can never self-assign admin roles.
5. **Temporal Integrity & Auditability**: Validated business records validate `createdAt == request.time` on create and immutable `createdAt` + `updatedAt == request.time` on update. Narrow public listing view increments intentionally leave timestamps unchanged. `auditLogs` are append-only (`update`/`delete` denied).

## High-Risk Rejected Payloads (Red Team Cases)

1. Unauthenticated `list` on `/wtbEnquiries` -> `PERMISSION_DENIED`.
2. Unauthenticated `list` on `/wtsEnquiries` (serial numbers) -> `PERMISSION_DENIED`.
3. Public `create` on `/wtsEnquiries` with `ownerConfirmed: false` -> `PERMISSION_DENIED`.
4. Public `create` on `/wtsEnquiries` injecting `negotiatedPrice: 100` -> `PERMISSION_DENIED` (shadow field).
5. Public `create` on `/serviceRequests` injecting `status: "COMPLETED"` -> `PERMISSION_DENIED`.
6. Public `create` on `/products` -> `PERMISSION_DENIED`.
7. Spoofed admin email with `email_verified: false` reading `/transactions` -> `PERMISSION_DENIED`.
8. Non-admin `create` on `/admins/{uid}` -> `PERMISSION_DENIED`.
9. Public `create` on `/wtbEnquiries` with `customerName` > 100 chars -> `PERMISSION_DENIED`.
10. Public `create` on `/productEnquiries` referencing non-existent `productId` -> `PERMISSION_DENIED`.
11. Unauthenticated `list` on `/certificateVerifications` -> `PERMISSION_DENIED` (exact-ID `get` only).
12. Admin `delete` or `update` on `/auditLogs/{logId}` -> `PERMISSION_DENIED` (immutable trail).

## Marketplace v2 staging checks (must run before production)

- Anonymous get/list/write on listingDrafts and marketplaceDeals: denied. Active admin: allowed under matching validation. Inactive non-bootstrap admin: denied.
- Public view increment from absent/0 to 1 and from N to N+1 on an active, non-zero-stock listing: allowed without timestamp change. Negative counts, skipping counts, and combined price/seller/status/timestamp edits: denied. No public writes on inactive/zero-unit listings.
- WTS submission with optional assuranceRequested boolean: allowed; wrong type: denied; legacy WTS without it remains valid. WTS conversion is transactional; duplicate conversion cannot create a second draft.
- Draft publish creates the sanitized public document and removes the private draft atomically. Legacy UNAVAILABLE public docs can be moved back to private draft intentionally.
- Sold/unavailable/zero-unit listings cannot accept new product enquiries.
- Quote creation requires QUOTED; amounts cannot change on update; invalid status jumps must be rejected. Admin manual tracking does not invoke any payment API.
- Public counter is approximate and susceptible to bot inflation/running up write volume. Before a larger launch, replace narrow anonymous increment with an App Check protected/rate-limited trusted server counter; monitor costs and review privacy.
- No client-side UI rule is a substitute for testing rules against the correct named Firestore database. The new rules have not been emulator-tested in this workspace.

## Marketplace v3 security acceptance checks (required in staging)

- Firebase Google sign-in is shared across buyer/seller modes. No public account directory. Public seller profile contains only uid, alias, city, bio, visibility and timestamps; published exact-ID reads are allowed, private exact-ID reads are limited to owner/admin, and public list is denied. Another user cannot alter an existing profile, attach their UID to someone else's submission, or inject private contact or verification fields.
- Signed-in BUY, WTB and WTS intake plus activity creation must occur in one atomic batch. Only the authenticated submitter's uid can be used; the activity entry mirrors the submitted reference/title and initial status. Guest intake remains possible without any owner UID. Private submissions remain admin-only, including for the submitter; only the sanitized activity entry can be read from their account. Admin status changes update the projection in the same transaction.
- An interested buyer must be signed in with a verified email, cannot be the seller, and must reference an active nonzero-stock listing whose actual seller UID belongs to a published seller profile. A new conversation ID must match the product/buyer/seller tuple. Seller UID travels from an explicitly consenting WTS submission via the private review draft to the published product. Existing listing attribution is not editable via normal update.
- Query inbox using participantUids array-contains current uid; non-participant (including admin) direct reads and list queries must fail, even if the thread ID is known. Another user's messages cannot be read or written. Membership and original listing reference are immutable. Sender UID must match authenticated participant; append message and last activity fields atomically; separate header forgery, message spoofing and message updates/deletes are denied.
- Closing is terminal for both participants; history remains visible to them. After closure, further sends must fail. No new chats after seller hides profile or listing becomes inactive; existing chats remain available. No chat attachment permission is added.
- Rules have NOT been compiled or exercised against Firebase Emulator or production in this workspace. Run the above checks with at least three distinct test identities and guest before deployment. App Check, abuse/rate controls, reports, and reviewed data-retention/account deletion procedures are a follow-up requirement before broad public rollout.

## Marketplace v4 security acceptance checks

See MARKETPLACE-V4-GUIDE.md for the full multi-identity staging test matrix. In addition to v3 protections, verify matching public badge projections, completed-deal review entitlement uniqueness, immutable review submissions, exact moderated public review projection, private reports with participant-scoped conversation reporting and recipient-scoped notification writes/reads. Do not deploy until the new rules compile and these tests pass on the correct named database. Curated Google customer reviews have admin-only writes and drafts, exact fields, validated source links and permission confirmation required for publication. The public query is restricted to published records. No Google Places API credentials or requests are used. No external push or automatic financial action is introduced.
