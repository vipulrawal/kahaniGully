# KahaniGully Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Family Ownership Isolation**: Every `/families/{userId}` document and every subcollection document (`stories`, `habitLogs`, `curatedReels`) MUST belong exclusively to `request.auth.uid == userId` with `ownerId == request.auth.uid`. No user may read, list, create, update, or delete another family's records.
2. **Parent Existence Gate (Master Gate)**: Subcollection documents (`stories`, `habitLogs`, `curatedReels`) cannot be created, updated, or read unless the parent `/families/{userId}` document exists and its `ownerId` matches `request.auth.uid`.
3. **Verified Identity**: All writes require `request.auth.token.email_verified == true`.
4. **Temporal & Immutability Integrity**: `ownerId` and `createdAt` are immutable after creation. On `create`, `createdAt == request.time && updatedAt == request.time`. On `update`, `updatedAt == request.time`.
5. **Strict Schema & Size Caps**: Every string, number, array, and ID is type-checked and bounded to prevent shadow fields and resource exhaustion.

## 2. The Dirty Dozen Adversarial Payloads
1. **Cross-Tenant Profile Read**: User B attempts `get` on `/families/userA`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creates `/families/userA`. Expected: `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: User A creates `/families/userA` with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: User A updates `/families/userA` adding `{ isAdmin: true }`. Expected: `PERMISSION_DENIED`.
5. **Immutable Field Tampering**: User A updates `/families/userA` changing `createdAt` or `ownerId`. Expected: `PERMISSION_DENIED`.
6. **Client Forged Timestamp**: User A creates a story with `createdAt: Timestamp(2020-01-01)`. Expected: `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: User A creates `/families/userA/stories/<200-char-junk-id>`. Expected: `PERMISSION_DENIED`.
8. **Orphaned Subcollection Write**: User A creates `/families/userA/stories/s1` before `/families/userA` exists. Expected: `PERMISSION_DENIED`.
9. **Oversized String / Denial of Wallet**: User A creates a story with a 10,000-char `title`. Expected: `PERMISSION_DENIED`.
10. **Array Overflow Attack**: User A updates `interests` with 25 entries (limit 8). Expected: `PERMISSION_DENIED`.
11. **Invalid YouTube ID Injection**: User A creates a curatedReel with `youtubeId: "javascript:alert(1)"`. Expected: `PERMISSION_DENIED`.
12. **Blanket List Scraping**: User B queries `list` on `/families/userA/stories`. Expected: `PERMISSION_DENIED`.
