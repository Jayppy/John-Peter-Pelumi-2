// Security Rule Verification Specification (Firestore & Storage Rules)
// Run Firestore/Storage assertions with Firebase Rules Emulator when Java/Emulator is available.
export const SECURITY_RULE_ASSERTIONS = [
  { id: 1, name: 'Unauthenticated Lead Scraping', op: 'LIST /leads', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Non-Admin Lead Read', op: 'GET /leads/lead-1', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Admin Privilege Escalation', op: 'CREATE /admins/attacker', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified Email Admin Spoof', op: 'GET /enquiries/e1 (email_verified=false)', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unpublished Draft Article Read', op: 'GET /articles/draft-1 (published=false)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow Field Injection on Lead', op: 'CREATE /leads/l1 { isAdmin: true }', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Oversized Document ID Poisoning', op: 'CREATE /enquiries/invalid$id', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Backdated Client Timestamp', op: 'CREATE /leads/l2 { createdAt: oldDate }', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Oversized Enquiry Payload (>3000 chars)', op: 'CREATE /enquiries/e2', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Initial Enquiry Status Tampering', op: 'CREATE /enquiries/e3 { status: replied }', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Private Site Settings Exfiltration', op: 'GET /siteSettings/private', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Analytics Event Mutation', op: 'UPDATE /analyticsEvents/ev1', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'Forged Email Delivery Audit Record', op: 'CREATE /emailDeliveries/mail-1', expected: 'PERMISSION_DENIED' },
  { id: 14, name: 'Forged Content Access Token Record', op: 'CREATE /contentAccess/acc-1', expected: 'PERMISSION_DENIED' },
  { id: 15, name: 'Client Lead Delivery Outcome Spoofing', op: 'CREATE /leads/l3 { source: ebook, deliveryStatus: delivered }', expected: 'PERMISSION_DENIED' },
  { id: 16, name: 'Unauthorized Gated Storage Read', op: 'STORAGE GET /gated/ebooks/pack.pdf', expected: 'PERMISSION_DENIED' },
  { id: 17, name: 'Unauthorized Public SVG Upload', op: 'STORAGE CREATE /public/xss.svg (image/svg+xml)', expected: 'PERMISSION_DENIED' },
  { id: 18, name: 'Admin Storage File Deletion', op: 'STORAGE DELETE /gated/ebooks/pack.pdf (verified admin)', expected: 'ALLOW' },
] as const;
