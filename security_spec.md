# GIEN Supervisory Platform — Firestore Security Architecture Spec

## Phase 0: Data Invariants

1. **Default-Deny Catch-All**: Every path not explicitly matched under `/databases/{database}/documents` is rejected (`allow read, write: if false;`).
2. **Authenticated Operator & Verified Identity Gate**: Every write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Path Variable Hardening (ID Poisoning Guard)**: Every single-document operation (`get`, `create`, `update`, `delete`) validates `isValidId(docId)` enforcing `1 <= docId.size() <= 128` and `^[a-zA-Z0-9_\-]+$`. Incoming payload `id` must match path `{docId}`.
4. **Strict Key Allowlisting & Anti-Shadow-Field Blueprint**: All writes validate `hasAll(...) && hasOnly(...)` via standalone `isValidAuditLogEvent()` and `isValidRiskHistoryPoint()` functions matching `firebase-blueprint.json` verbatim.
5. **Owner Binding & Zero Query Trust**: `ownerUid` must equal `request.auth.uid`. `allow get` and `allow list` both check `resource.data.ownerUid == request.auth.uid` (no blanket `isSignedIn()` reads).
6. **Temporal Integrity**: `createdAt` must strictly equal `request.time` (server timestamp only; client timestamps rejected).
7. **WORM Immutability**: Both `/audit_logs/{eventId}` (SEC Rule 17a-4(f) audit records) and `/systemic_risk_history/{pointId}` (historical telemetry snapshots) forbid client `update` and `delete` (`allow update, delete: if false;`).

---

## The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)

1. **Shadow Ghost Field Injection (`/audit_logs/AUD-001`)**: Valid fields plus `isAdminOverride: true` -> Rejected by `hasOnly(...)`.
2. **Shadow Ghost Field Injection (`/systemic_risk_history/SRH-001`)**: Valid fields plus `verifiedByAdmin: true` -> Rejected by `hasOnly(...)`.
3. **Cross-Owner Identity Spoofing (`/audit_logs/AUD-002`)**: Authenticated as `uid-A` writing `ownerUid: "uid-B"` -> Rejected by `data.ownerUid == request.auth.uid`.
4. **Unverified Email Spoof (`/systemic_risk_history/SRH-002`)**: `request.auth.token.email_verified == false` -> Rejected by `isVerifiedUser()`.
5. **ID Poisoning Oversized Path (`/systemic_risk_history/<200 chars>`)**: Document ID length > 128 or containing spaces/`$` -> Rejected by `isValidId(pointId)`.
6. **Payload/Path Mismatch (`/systemic_risk_history/SRH-003`)**: Path ID `SRH-003` with `data.id: "SRH-999"` -> Rejected by `incoming().id == pointId`.
7. **Forged Client Timestamp (`/systemic_risk_history/SRH-004`)**: `createdAt` set to client timestamp string instead of `request.time` -> Rejected by `incoming().createdAt == request.time`.
8. **Invalid Out-of-Bounds Metric Value (`/systemic_risk_history/SRH-005`)**: `gSri: 4.5` or `pDoom: -0.01` outside `[0, 1]` -> Rejected by numeric range guards.
9. **Type Confusion Attack (`/systemic_risk_history/SRH-006`)**: `gSri: "0.31"` (string instead of number) or `dayIndex: "5"` (string instead of int) -> Rejected by type checks (`is number`, `is int`).
10. **Invalid Date Format Regex (`/systemic_risk_history/SRH-007`)**: `dateLabel: "11/24/2026"` -> Rejected by `matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')`.
11. **Unscoped Collection Query Scraping (`list /systemic_risk_history`)**: Querying `/systemic_risk_history` without `where('ownerUid', '==', auth.uid)` -> Rejected by `allow list: if isSignedIn() && resource.data.ownerUid == request.auth.uid`.
12. **WORM Mutation / Deletion Attempt (`update` or `delete /audit_logs/AUD-001` or `/systemic_risk_history/SRH-001`)**: Owner attempting to alter historical risk telemetry or delete an audit log -> Rejected by `allow update, delete: if false`.
