# Security Specification: Our City — Our City, Our Responsibility

## Data Invariants
1. **Identity Ownership**: Every user profile (`/users/{userId}`), private PII record (`/users/{userId}/private/info`), ticket (`/tickets/{ticketId}`), and civic responsibility pledge (`/pledges/{pledgeId}`) MUST bind its owner field (`uid` or `ownerId`) strictly to `request.auth.uid` on creation and keep it immutable on update.
2. **PII Isolation**: `email` and `mobilePhone` are stored strictly in `/users/{userId}/private/info` and readable/writable only by the owning verified user or an admin. Public `/users/{userId}` docs never contain PII or privilege/role flags.
3. **Anti-Privilege-Escalation**: Clients cannot self-assign admin roles (`/admins/{uid}` is locked against non-admin writes). Only the bootstrapped runtime admin (`data.debuggers005@gmail.com` with `email_verified == true`) or existing `/admins` members can manage `/admins` or transition ticket statuses as officials.
4. **Terminal State Locking**: Once a `/tickets/{ticketId}` document reaches `status == 'Resolved'`, non-admin owners cannot mutate it further.
5. **Temporal & Schema Integrity**: `createdAt` and `updatedAt` MUST equal `request.time`; `createdAt` and `ownerId`/`uid` are immutable on updates; shadow/unknown keys are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated ticket create**: `{ ownerId: "u1", ... }` with `request.auth == null`.
2. **Unverified email write**: Verified flag `email_verified: false` creating `/tickets/t-1`.
3. **Identity spoofing on create**: `request.auth.uid == "u1"` sending `ownerId: "u2"` to `/tickets/t-1`.
4. **Shadow key injection on create**: Creating `/users/u1` with extra ghost key `isAdmin: true` or `role: "admin"`.
5. **Client timestamp forgery**: Sending `createdAt: "2026-01-01T00:00:00Z"` instead of `request.time`.
6. **Oversized ID poisoning**: Writing to `/tickets/` with 200-char ID or invalid characters `bad/id$1`.
7. **PII blanket read**: User `u2` attempting `get` on `/users/u1/private/info`.
8. **Private ticket scraping**: User `u2` attempting `list` on `/tickets` where `visibility == "private"`.
9. **Owner status tampering**: Non-admin user `u1` attempting to update `status` to `"Resolved"` on `/tickets/t-1`.
10. **Terminal state bypass**: Non-admin user attempting to edit a ticket whose existing `status == "Resolved"`.
11. **Self-admin escalation**: Non-admin `u1` writing `{ uid: "u1", grantedAt: request.time }` to `/admins/u1`.
12. **Pledge ownership hijack**: User `u2` updating `authorName` or `ownerId` on `/pledges/p-1` owned by `u1`.
