# Security Specification — BIOL 2401 Section 1X01 NotebookLM Repository

## 1. Data Invariants
1. **Zero Student PII**: `/notebooks/{notebookId}` never accepts `firstName`, `lastName`, `email`, or full student ID fields. Only `studentCode` (`^Student_[0-9]{1,2}$`), `studentLast4` (`^[0-9]{4}$`), and opaque `authorUid` are allowed via strict `keys().hasOnly(...)`.
2. **Verified Identity Ownership**: Creating a `/notebooks/{notebookId}` document requires a signed-in user with `request.auth.token.email_verified == true` and `incoming().authorUid == request.auth.uid` (or `isAdmin()`).
3. **Immutable Assignment Binding**: Once created, `nlmId`, `sloId`, `chapterNumber`, `studentCode`, `studentLast4`, `authorUid`, `visibility`, and `createdAt` cannot be modified on update. Only `notebookUrl`, `deliverables`, `notes`, and `updatedAt` may change.
4. **Canonical Document ID & Resource Bounds**: Every single-doc operation validates `isValidId(id)` and enforces `.size()` limits on every string and array (`deliverables.size() <= 5` and `hasOnly` allowed deliverable values).
5. **Strict Server Timestamps**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. **Admin Separation**: Only the verified instructor (`vhgarcia100@gmail.com` with `email_verified == true` or `/admins/{uid}`) may modify `/settings/courseConfig` or moderate/delete another user's notebook link. `/admins/{uid}` is never client-writable.
7. **No Blanket List Reads**: `/notebooks` list queries explicitly enforce `resource.data.visibility == 'public_course'`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/notebooks/NLM1_CH01-SLO01` with `auth == null`.
2. **Unverified Email Create**: Create `/notebooks/NLM1_CH01-SLO01` with `auth.token.email_verified == false`.
3. **Identity Spoofing**: Create `/notebooks/NLM1_CH01-SLO01` where `authorUid != request.auth.uid`.
4. **Shadow / Ghost Field Injection (PII Leak)**: Create `/notebooks/NLM1_CH01-SLO01` containing extra key `studentName: "Jane Doe"` or `isAdmin: true`.
5. **Cross-User Overwrite**: Non-owner, non-admin attempts to `update` another student's notebook URL.
6. **Immutable Field Tampering**: Owner attempts to `update` `studentCode`, `sloId`, `authorUid`, or `createdAt`.
7. **Value Poisoning (URL Scheme)**: Create/update `notebookUrl` with `javascript:alert(1)` or a >500 character string.
8. **Array Poisoning**: Create/update `deliverables` with 6 items or disallowed value `"malware"`.
9. **Client Timestamp Forgery**: Create with `createdAt` set to a past client timestamp instead of `request.time`.
10. **ID Poisoning**: Create `/notebooks/` with invalid ID containing spaces or >128 chars.
11. **Privilege Escalation on Course Config**: Non-admin student attempts to overwrite `/settings/courseConfig` (`officialSeed`).
12. **Self-Admin Registration**: Authenticated user attempts to create `/admins/{theirUid}`.
