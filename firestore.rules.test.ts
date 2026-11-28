/**
 * Dirty Dozen Security Rule Verification Spec for Our City, Our Responsibility
 * Documents the 12 adversarial payloads expected to fail with PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_SECURITY_CASES = [
  {
    name: '1. Unauthenticated non-anonymous ticket create',
    path: 'tickets/t-unauth',
    auth: null,
    payload: { ownerId: 'u1', anonymous: false, visibility: 'public' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unauthenticated or non-admin private anonymous ticket read',
    path: 'tickets/t-anon-private',
    auth: { uid: 'u2', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified email ticket/feedPost create',
    path: 'tickets/t-unverified',
    auth: { uid: 'u1', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Identity spoofing on create',
    path: 'tickets/t-spoof',
    auth: { uid: 'u1', email_verified: true },
    payload: { ownerId: 'u2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow field privilege escalation on profile',
    path: 'users/u1',
    auth: { uid: 'u1', email_verified: true },
    payload: { uid: 'u1', isAdmin: true, role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Client timestamp forgery',
    path: 'tickets/t-time',
    auth: { uid: 'u1', email_verified: true },
    payload: { createdAt: '2026-01-01T00:00:00.000Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. ID poisoning (invalid ID format / length)',
    path: 'tickets/' + 'x'.repeat(200),
    auth: { uid: 'u1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. PII read across users',
    path: 'users/u1/private/info',
    auth: { uid: 'u2', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Non-admin siteConfig / jurisdictions mutation',
    path: 'siteConfig/landing',
    auth: { uid: 'u1', email_verified: true },
    payload: { heroTitle: 'Hijacked Portal' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Non-admin resolving own ticket or mutating resolved ticket',
    path: 'tickets/t-1',
    auth: { uid: 'u1', email_verified: true },
    payload: { status: 'Resolved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Self-grant admin roster entry',
    path: 'admins/u1',
    auth: { uid: 'u1', email_verified: true },
    payload: { uid: 'u1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. FeedPost / Pledge ownership hijack',
    path: 'feedPosts/fp-1',
    auth: { uid: 'u2', email_verified: true },
    payload: { ownerId: 'u2' },
    expected: 'PERMISSION_DENIED',
  },
] as const;
