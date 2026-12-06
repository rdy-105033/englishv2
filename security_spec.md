# Security Specification for LexiAtlas Shared Dictionary Cache

## 1. Data Invariants
1. `shared_dictionary/{wordKey}` holds public non-PII bilingual dictionary entries keyed by sanitized word key (`^[a-zA-Z0-9_-]{1,80}$`).
2. `shared_query_aliases/{aliasKey}` maps normalized query hashes (`^[a-zA-Z0-9_-]{1,80}$`) to an existing canonical `wordKey` in `shared_dictionary`.
3. `users/{userId}` holds private per-user study stats; only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can `get`, `create`, or `update` their own profile. Collection-wide `list` and `delete` are forbidden.
4. `users/{userId}/cards/{cardId}` holds private per-user SRS flashcards. Master Gate requires parent `users/{userId}` existence (`ownerId == request.auth.uid`), owner verification (`isOwner(userId)`), verified email (`email_verified == true`), and `resource.data.ownerId == request.auth.uid` on `list`.
5. `createdAt`, `ownerId`, `cardId`, and `cardCreatedAt` are immutable after creation; `updatedAt` must equal `request.time` on create and update.
6. Every string, list, and map field has strict `.size()` / numeric bounds and exact key allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` action branches on update).

## 2. Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Create**: `{ ...validEntry, isAdmin: true }` -> `PERMISSION_DENIED`.
2. **Oversized Document ID (`wordKey` > 80 chars)**: `/shared_dictionary/${'a'.repeat(120)}` -> `PERMISSION_DENIED`.
3. **Invalid Characters in Document ID**: `/shared_dictionary/hello$world` -> `PERMISSION_DENIED`.
4. **Client-Spoofed `createdAt` Timestamp**: `createdAt: Timestamp.fromMillis(1000)` -> `PERMISSION_DENIED`.
5. **Mutating Immutable `createdAt` / `ownerId` on Update**: changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
6. **Oversized String Poisoning**: `coreSummaryZh: 'x'.repeat(2000)` or `personalNote: 'x'.repeat(2500)` -> `PERMISSION_DENIED`.
7. **Unbounded Array Poisoning**: `definitions` with 25 items -> `PERMISSION_DENIED`.
8. **Cross-User Read/Write Spoofing**: User B reading/writing `/users/{userA}/cards/resilient` -> `PERMISSION_DENIED`.
9. **Unverified Email Write Attempt**: authenticated user with `email_verified: false` writing `/users/{uid}/cards/resilient` -> `PERMISSION_DENIED`.
10. **Orphaned Card Subcollection Create**: creating `/users/{uid}/cards/resilient` before `/users/{uid}` exists -> `PERMISSION_DENIED`.
11. **Collection List / Scrape Attempt**: `getDocs(collection(db, 'shared_dictionary'))` or `getDocs(collection(db, 'users'))` -> `PERMISSION_DENIED`.
12. **Invalid SRS Status Enum**: `status: 'hacker'` on `/users/{uid}/cards/resilient` -> `PERMISSION_DENIED`.
