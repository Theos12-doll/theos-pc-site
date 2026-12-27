# THEOS PC Security Specification & Test Scenarios

## Core Data Invariants

1. **Zero Public PII**: `wtbEnquiries`, `wtsEnquiries`, `serviceRequests`, `productEnquiries`, `dealers`, `warranties`, `warrantyClaims`, `inventory`, `transactions`, `certifications`, and `auditLogs` can never be read or listed by unauthenticated users or non-admin users.
2. **Public Projection Isolation**: Public `products` never store `serialNumber`, `acquisitionCost`, `dealerPhone`, or profit margin fields. Public `certificateVerifications` allows exact-ID `get` only and omits private notes, customer references, and serial numbers.
3. **Consent & Status Enforcement**: `wtsEnquiries` requires `ownerConfirmed == true` and `inspectionAgreed == true` at creation. All public intake forms force `status == 'ENQUIRY RECEIVED'` and forbid setting `adminNotes`, `negotiatedPrice`, `diagnosis`, or `repairCost` on create.
4. **Verified Admin RBAC**: Admin access requires either `request.auth.token.email_verified == true` for a verified allowlisted admin email or an existing `/admins/{uid}` document. Users can never self-assign admin roles.
5. **Temporal Integrity & Auditability**: All documents validate `createdAt == request.time` on create and immutable `createdAt` + `updatedAt == request.time` on update. `auditLogs` are append-only (`update`/`delete` denied).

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
