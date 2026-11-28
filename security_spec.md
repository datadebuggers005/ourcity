# Security Specification: Our City — Our City, Our Responsibility

## Data Invariants
1. **Identity Ownership**: Every user profile (`/users/{userId}`), private PII record (`/users/{userId}/private/info`), signed-in ticket (`/tickets/{ticketId}`), signed-in feed post (`/feedPosts/{postId}`), and civic responsibility pledge (`/pledges/{pledgeId}`) MUST bind its owner field (`uid` or `ownerId`) strictly to `request.auth.uid` on creation and keep it immutable on update.
2. **Guest Anonymous Reporting Boundary**: Unauthenticated guest submissions are permitted ONLY for creating:
   - Private admin-visible anonymous tickets (`/tickets/{ticketId}`) where `ownerId == 'guest'`, `anonymous == true`, `citizenId == 'Anonymous'`, `status == 'Submitted'`, and `visibility == 'private'`.
   - Public anonymized feed summaries (`/feedPosts/{postId}`) where `ownerId == 'guest'`, `anonymous == true`, `author == 'Anonymous Citizen'`, and `visibility == 'public'`.
   Guests CANNOT read private tickets, update any record, delete any record, or write to `users`, `pledges`, `siteConfig`, `jurisdictions`, or `admins`.
3. **PII Isolation**: `email` and `mobilePhone` are stored strictly in `/users/{userId}/private/info` and readable/writable only by the owning verified user or an admin. Public `/users/{userId}` docs never contain PII or privilege/role flags.
4. **Anti-Privilege-Escalation**: Clients cannot self-assign admin roles (`/admins/{uid}` is locked against non-admin writes). Only the bootstrapped runtime admin (`data.debuggers005@gmail.com` with `email_verified == true`) or existing `/admins` members can manage `/admins`, `siteConfig`, `jurisdictions`, or transition ticket statuses as officials.
5. **Terminal State Locking**: Once a `/tickets/{ticketId}` document reaches `status == 'Resolved'`, non-admin owners cannot mutate it further.
6. **Temporal & Schema Integrity**: `createdAt` and `updatedAt` MUST equal `request.time`; `createdAt` and `ownerId`/`uid` are immutable on updates; shadow/unknown keys are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated non-anonymous ticket create**: `{ ownerId: "u1", anonymous: false, ... }` with `request.auth == null`.
2. **Unauthenticated private ticket read**: Reading `/tickets/t-anon-1` (`visibility: "private"`) when `request.auth == null` or non-admin `u2`.
3. **Unverified email write**: `email_verified: false` creating `/tickets/t-1` or `/feedPosts/p-1`.
4. **Identity spoofing on create**: `request.auth.uid == "u1"` sending `ownerId: "u2"` to `/tickets/t-1` or `/feedPosts/p-1`.
5. **Shadow key injection on create**: Creating `/users/u1` with extra ghost key `isAdmin: true` or `role: "admin"`.
6. **Client timestamp forgery**: Sending `createdAt: "2026-01-01T00:00:00Z"` instead of `request.time`.
7. **Oversized ID poisoning**: Writing to `/tickets/` with 200-char ID or invalid characters `bad/id$1`.
8. **PII blanket read**: User `u2` attempting `get` on `/users/u1/private/info`.
9. **Non-admin siteConfig tampering**: Regular citizen `u1` trying to write `/siteConfig/landing` or `/jurisdictions/mumbai`.
10. **Owner status tampering / terminal state bypass**: Non-admin user `u1` trying to set `status: "Resolved"` or mutate a resolved ticket.
11. **Self-admin escalation**: Non-admin `u1` writing `{ uid: "u1", grantedAt: request.time }` to `/admins/u1`.
12. **Pledge / FeedPost ownership hijack**: User `u2` updating `authorName` or `ownerId` on `/pledges/p-1` or `/feedPosts/fp-1` owned by `u1`.
