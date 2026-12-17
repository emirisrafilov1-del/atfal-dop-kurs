# Security Specification — Atfal School CMS (Anonymous Auth + Password Proof)

## 1. Data Invariants
1. **Password-Protected Anonymous Moderator Access**: Visitors do NOT need any personal account. To enter Moderator Studio, the client signs in via Firebase Anonymous Auth and must create `/moderatorSessions/{uid}` with a 64-char SHA-256 hex digest whose `hashing.sha256(digest).toBase64()` matches the stored `doubleHash` in `/moderatorConfig/lock` (or the initial strong password hash in rules).
2. **Non-Moderator Rejection**: Any anonymous user without an active verified `/moderatorSessions/{uid}` document receives `PERMISSION_DENIED` on writes to `/siteConfig/main`, reads/writes to `/snapshots`, `/auditLog`, and `/moderatorConfig/lock`.
3. **Zero Client Secrets & Zero Hash Reads**: `/moderatorConfig/lock` enforces `allow read: if false;` so no client can read the stored password hash. Rules evaluate it internally via `get()`.
4. **Immutable Sessions & Snapshots**: `/moderatorSessions/{sessionUid}` forbids `list` and `update`; only `create` (with valid password proof) and owner `delete` (logout) are allowed. `/snapshots` forbids `update`; `/auditLog` forbids `update` and `delete`; `/siteConfig/main` forbids `delete`.
5. **Strict Keys, Types, Bounds, and Server Timestamps**:
   - Every string and array is bounded by `.size()` checks matching `firebase-blueprint.json`.
   - Every `updatedAt`, `createdAt`, and `at` field MUST equal `request.time`.
   - Every `updatedBy`, `createdBy`, `actorUid` MUST match `request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Anonymous User Without Session Writes CMS**: Anonymous UID without `/moderatorSessions/{uid}` tries `setDoc('/siteConfig/main', validSiteConfig)` -> MUST FAIL (`PERMISSION_DENIED`).
2. **Wrong Password Proof**: Anonymous UID tries `setDoc('/moderatorSessions/' + uid, { active: true, digest: '0'.repeat(64), createdAt: request.time })` -> MUST FAIL (`PERMISSION_DENIED`).
3. **Cross-UID Session Creation**: Anonymous UID `A` tries to create `/moderatorSessions/B` -> MUST FAIL (`request.auth.uid == sessionUid`).
4. **Unauthenticated Config Read**: Anyone tries `getDoc('/moderatorConfig/lock')` -> MUST FAIL (`allow read: if false`).
5. **Unauthorized Password Rotation**: Anonymous user without active session tries `setDoc('/moderatorConfig/lock', ...)` -> MUST FAIL (`isAdmin()`).
6. **Shadow / Ghost Field Injection**: Active moderator writes `/siteConfig/main` with extra `{ ghost: true }` -> MUST FAIL (`hasOnly`).
7. **Spoofed actorUid in Audit Log**: Active moderator writes `/auditLog/log1` with `actorUid: 'other'` -> MUST FAIL (`actorUid == request.auth.uid`).
8. **Client-Forged Timestamp**: Active moderator writes `/siteConfig/main` with `updatedAt: new Date(0)` -> MUST FAIL (`updatedAt == request.time`).
9. **Anonymous List on Sessions**: Attacker queries `collection(db, 'moderatorSessions')` -> MUST FAIL (`allow list: if false`).
10. **Non-Moderator Snapshot Read**: Anonymous visitor without session queries `/snapshots` -> MUST FAIL (`PERMISSION_DENIED`).
11. **Array Overflow (> 80 courses)**: Active moderator writes 81 courses in `/siteConfig/main` -> MUST FAIL (`courses.size() <= 80`).
12. **Delete Live Site Config**: Attacker or moderator tries `deleteDoc('/siteConfig/main')` -> MUST FAIL (`allow delete: if false`).
