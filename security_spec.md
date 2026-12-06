# Security Specification for LexiAtlas Shared Dictionary Cache

## 1. Data Invariants
1. `shared_dictionary/{wordKey}` holds public non-PII bilingual dictionary entries keyed by sanitized word key (`^[a-zA-Z0-9_-]{1,80}$`).
2. `shared_query_aliases/{aliasKey}` maps normalized query hashes (`^[a-zA-Z0-9_-]{1,80}$`) to an existing canonical `wordKey` in `shared_dictionary`.
3. Collection-wide `list` and `delete` operations are permanently forbidden on both collections to prevent bulk scraping and vandalism.
4. `createdAt` is immutable on update and must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
5. Every string, list, and map field has strict `.size()` bounds and exact key allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update).

## 2. Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Create**: `{ ...validEntry, isAdmin: true }` -> `PERMISSION_DENIED`.
2. **Oversized Document ID (`wordKey` > 80 chars)**: `/shared_dictionary/${'a'.repeat(120)}` -> `PERMISSION_DENIED`.
3. **Invalid Characters in Document ID**: `/shared_dictionary/hello$world` -> `PERMISSION_DENIED`.
4. **Client-Spoofed `createdAt` Timestamp**: `createdAt: Timestamp.fromMillis(1000)` -> `PERMISSION_DENIED`.
5. **Mutating Immutable `createdAt` on Update**: changing `createdAt` during refresh -> `PERMISSION_DENIED`.
6. **Oversized String Poisoning**: `coreSummaryZh: 'x'.repeat(2000)` -> `PERMISSION_DENIED`.
7. **Unbounded Array Poisoning**: `definitions` with 25 items -> `PERMISSION_DENIED`.
8. **Missing Required Field (`memoryHook`)**: omitting `memoryHook` on create -> `PERMISSION_DENIED`.
9. **Wrong Type Field (`examples: "not-a-list"`)**: invalid type -> `PERMISSION_DENIED`.
10. **Orphaned Alias Create**: creating `shared_query_aliases/foo` pointing to non-existent `wordKey` -> `PERMISSION_DENIED`.
11. **Collection List / Scrape Attempt**: `getDocs(collection(db, 'shared_dictionary'))` -> `PERMISSION_DENIED`.
12. **Delete Attempt on Shared Entry**: `deleteDoc(doc(db, 'shared_dictionary', 'resilient'))` -> `PERMISSION_DENIED`.
