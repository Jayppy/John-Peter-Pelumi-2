# Security Specification & Remediation Invariants (`security_spec.md`)

## 1. Data & Storage Invariants

1. **PII & Audit Isolation**: `leads`, `enquiries`, `emailDeliveries`, `contentAccess`, `admins`, `auditLogs`, and `siteSettings/private` are unreadable (`get` and `list`) by unauthenticated visitors or non-admin authenticated users.
2. **Backend-Controlled Audit Writes**: `emailDeliveries` and `contentAccess` enforce `allow create: if false;` in `firestore.rules`; only trusted backend routes via Firebase Admin SDK record them. Public `leads` creation restricts clients to `resource_unlock` / `newsletter` with `deliveryStatus == 'not_applicable'` so visitors cannot forge `ebook` delivery outcomes.
3. **Private Storage Confinement**: Gated files uploaded to Firebase Storage under `/gated/**` never generate permanent `getDownloadURL` tokens; only private object paths are sealed (`aes1:` AES-256-GCM) and streamed by authenticated/token-verified backend routes (`/api/ebook/download`, `/api/resources/:id/download`, `/api/articles/:id/attachment`).
4. **Split Storage Permissions & Raster Image Filtering**: `storage.rules` separates `allow create, update:` (with size limits & MIME allowlists excluding `image/svg+xml`) from `allow delete: if isVerifiedAdmin();` because `request.resource` is `null` on delete.
5. **Production Secret Enforcement**: In `NODE_ENV=production`, `SESSION_SECRET` and `CONTENT_SEAL_SECRET` (>= 32 chars) are strictly required; unauthenticated `env1:` base64 and plaintext fallbacks are completely removed.
6. **Published Content Enforcement & Path Hardening**: Public `get` and `list` on public content collections require `resource.data.published == true` (guarded with `resource != null`), and all collection matches validate `isValidId(id)`.
