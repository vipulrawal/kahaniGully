/**
 * Firestore Security Rules Test Specification (Phase 0 TDD)
 * Verifies all 12 Dirty Dozen adversarial payloads return PERMISSION_DENIED
 * against the KahaniGully ruleset.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  actorUid: string | null;
  emailVerified: boolean;
  operation: "get" | "list" | "create" | "update" | "delete";
  path: string;
  payload?: Record<string, unknown>;
  expected: "DENY" | "ALLOW";
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: "DD-01",
    name: "Cross-Tenant Profile Read",
    actorUid: "userB",
    emailVerified: true,
    operation: "get",
    path: "/families/userA",
    expected: "DENY",
  },
  {
    id: "DD-02",
    name: "Unverified Email Write",
    actorUid: "userA",
    emailVerified: false,
    operation: "create",
    path: "/families/userA",
    payload: { ownerId: "userA", childName: "Kabir", childAge: 6 },
    expected: "DENY",
  },
  {
    id: "DD-03",
    name: "Identity Spoofing on Create",
    actorUid: "userA",
    emailVerified: true,
    operation: "create",
    path: "/families/userA",
    payload: { ownerId: "userB", childName: "Kabir", childAge: 6 },
    expected: "DENY",
  },
  {
    id: "DD-04",
    name: "Shadow Ghost Field Injection",
    actorUid: "userA",
    emailVerified: true,
    operation: "update",
    path: "/families/userA",
    payload: { childName: "Kabir", isAdmin: true },
    expected: "DENY",
  },
  {
    id: "DD-05",
    name: "Immutable Field Tampering",
    actorUid: "userA",
    emailVerified: true,
    operation: "update",
    path: "/families/userA",
    payload: { ownerId: "userC" },
    expected: "DENY",
  },
  {
    id: "DD-06",
    name: "Client Forged Timestamp",
    actorUid: "userA",
    emailVerified: true,
    operation: "create",
    path: "/families/userA/stories/s1",
    payload: { ownerId: "userA", createdAt: "2020-01-01T00:00:00Z" },
    expected: "DENY",
  },
  {
    id: "DD-07",
    name: "ID Poisoning Attack",
    actorUid: "userA",
    emailVerified: true,
    operation: "create",
    path: `/families/userA/stories/${"x".repeat(200)}`,
    expected: "DENY",
  },
  {
    id: "DD-08",
    name: "Orphaned Subcollection Write",
    actorUid: "userNoProfile",
    emailVerified: true,
    operation: "create",
    path: "/families/userNoProfile/stories/s1",
    expected: "DENY",
  },
  {
    id: "DD-09",
    name: "Oversized String Denial of Wallet",
    actorUid: "userA",
    emailVerified: true,
    operation: "create",
    path: "/families/userA/stories/s2",
    payload: { ownerId: "userA", title: "A".repeat(10000) },
    expected: "DENY",
  },
  {
    id: "DD-10",
    name: "Array Overflow Attack",
    actorUid: "userA",
    emailVerified: true,
    operation: "update",
    path: "/families/userA",
    payload: { interests: Array.from({ length: 25 }, (_, i) => `tag${i}`) },
    expected: "DENY",
  },
  {
    id: "DD-11",
    name: "Invalid YouTube ID Injection",
    actorUid: "userA",
    emailVerified: true,
    operation: "create",
    path: "/families/userA/curatedReels/r1",
    payload: { ownerId: "userA", youtubeId: "javascript:alert(1)" },
    expected: "DENY",
  },
  {
    id: "DD-12",
    name: "Blanket List Scraping",
    actorUid: "userB",
    emailVerified: true,
    operation: "list",
    path: "/families/userA/stories",
    expected: "DENY",
  },
];
