# GIEN Supervisory Platform — Firestore Security Architecture Spec

## Phase 0: Data Invariants

1. **Default-Deny Catch-All**: Every path not explicitly matched under `/databases/{database}/documents` is rejected (`allow read, write: if false;`).
2. **Authenticated Operator & Verified Identity Gate**: Every write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Path Variable Hardening (ID Poisoning Guard)**: Every single-document operation (`get`, `create`, `update`, `delete`) validates `isValidId(docId)` enforcing `1 <= docId.size() <= 128` and `^[a-zA-Z0-9_\-]+$`. Incoming payload `id` must match path `{docId}`. For `/user_profiles/{uid}` and `/game_scores/{uid}`, `{uid}` must strictly match `request.auth.uid`.
4. **Strict Key Allowlisting & Anti-Shadow-Field Blueprint**: All writes validate `hasAll(...) && hasOnly(...)` via standalone `isValidAuditLogEvent()`, `isValidRiskHistoryPoint()`, `isValidUserProfileDoc()`, and `isValidGameScoreDoc()` functions matching `firebase-blueprint.json` verbatim.
5. **Owner Binding & Zero Query Trust**: `ownerUid` must equal `request.auth.uid`. `allow get` checks `existing().ownerUid == request.auth.uid`; `allow list` on `/audit_logs` and `/systemic_risk_history` checks `resource.data.ownerUid == request.auth.uid`; `/user_profiles` and `/game_scores` forbid `list` and `delete` outright to guarantee PII and single-doc isolation.
6. **Temporal Integrity & Immortal Fields**: `createdAt` must strictly equal `request.time` on `create`, and remain immutable (`incoming().createdAt == existing().createdAt`) on `update` alongside `incoming().ownerUid == existing().ownerUid` and `incoming().id == existing().id`. Mutable updates require `incoming().updatedAt == request.time` and explicit `affectedKeys().hasOnly(...)`.
7. **WORM Immutability & Bounded Arrays**: Both `/audit_logs/{eventId}` and `/systemic_risk_history/{pointId}` forbid client `update` and `delete` (`allow update, delete: if false;`). Bounded arrays on `/game_scores/{uid}` enforce `.size() <= 20` and head element string type/length checks.

---

## The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)

1. **Shadow Ghost Field Injection (`/audit_logs/AUD-001`)**: Valid fields plus `isAdminOverride: true` -> Rejected by `hasOnly(...)`.
2. **Shadow Ghost Field Injection (`/user_profiles/operator-01`)**: Valid fields plus `isSuperAdmin: true` -> Rejected by `isValidUserProfileDoc()`.
3. **Cross-Owner Identity Spoofing (`/audit_logs/AUD-002` or `/user_profiles/operator-02`)**: Authenticated as `operator-01` writing `ownerUid: "operator-02"` or path `/user_profiles/operator-02` -> Rejected by `uid == request.auth.uid` and `data.ownerUid == request.auth.uid`.
4. **Unverified Email Spoof (`/game_scores/operator-01`)**: `request.auth.token.email_verified == false` -> Rejected by `isVerifiedUser()`.
5. **ID Poisoning Oversized Path (`/systemic_risk_history/<200 chars>`)**: Document ID length > 128 or containing spaces/`$` -> Rejected by `isValidId(pointId)`.
6. **Payload/Path Mismatch (`/systemic_risk_history/SRH-003`)**: Path ID `SRH-003` with `data.id: "SRH-999"` -> Rejected by `incoming().id == pointId`.
7. **Forged Client Timestamp (`/user_profiles/operator-01`)**: `createdAt` or `updatedAt` set to client timestamp string instead of `request.time` -> Rejected by `== request.time`.
8. **Invalid Out-of-Bounds Metric/Score (`/game_scores/operator-01` or `/systemic_risk_history/SRH-005`)**: `score: 999999` or `gSri: 4.5` -> Rejected by integer/numeric range guards.
9. **Score Backsliding Bypass (`/game_scores/operator-01`)**: Updating `score` downward without resetting `streak == 0` and clearing solved arrays -> Rejected by action-based update gates.
10. **Immortal `createdAt` Tampering (`/user_profiles/operator-01` update)**: Attempting to overwrite `createdAt` or `ownerUid` during profile update -> Rejected by `incoming().createdAt == existing().createdAt` and `affectedKeys().hasOnly(...)`.
11. **Unscoped Collection Query Scraping (`list /user_profiles`, `list /game_scores`, or unscoped `list /audit_logs`)**: Rejected by `allow list: if false;` on single-doc collections and `resource.data.ownerUid == request.auth.uid` on `/audit_logs`.
12. **WORM Mutation / Deletion Attempt (`update` or `delete /audit_logs/AUD-001` or `/systemic_risk_history/SRH-001`)**: Owner attempting to alter historical risk telemetry or delete an audit log -> Rejected by `allow update, delete: if false`.
