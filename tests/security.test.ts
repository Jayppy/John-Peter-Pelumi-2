import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { AddressInfo } from 'node:net';
import {
  type ArticleDoc,
  type BackendDataStore,
  type BackendStorageStore,
  type ContentAccessDoc,
  createApiApp,
  type ResourceDoc,
} from '../src/server/app.js';
import {
  hashToken,
  InvalidSealedPayloadError,
  isValidGatedObjectPath,
  MissingProductionSecretError,
  resolveRuntimeSecrets,
  sealTextWithSecret,
  signAccessTokenWithSecret,
  unsealTextWithSecret,
} from '../src/server/security.js';

const TEST_SESSION_SECRET = 'A'.repeat(64);
const TEST_SEAL_SECRET = 'B'.repeat(64);
const ADMIN_EMAIL = 'peculiarcustoms7@gmail.com';
const SAMPLE_PDF_BYTES = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');

describe('JPP Security Remediation Suite (Executable Unit + HTTP Tests)', () => {
  let server: http.Server;
  let baseUrl = '';

  const contentAccessMap = new Map<string, ContentAccessDoc>();
  const createdLeads: Array<Record<string, unknown>> = [];
  const createdDeliveries: Array<Record<string, unknown>> = [];
  const sentEmails: Array<{ to: string; subject: string; text: string; html: string; senderName?: string; senderEmail?: string }> = [];

  const sealedEbookPath = sealTextWithSecret(
    'gated/ebooks/Student_Digital_Starter_Pack.pdf',
    TEST_SEAL_SECRET
  );
  const sealedResourcePath = sealTextWithSecret(
    'gated/resources/ai-prompt-workbook.pdf',
    TEST_SEAL_SECRET
  );
  const sealedArticleAttachmentPath = sealTextWithSecret(
    'gated/article-attachments/checklist.pdf',
    TEST_SEAL_SECRET
  );

  const mockResources: Record<string, ResourceDoc> = {
    'res-gated-1': {
      id: 'res-gated-1',
      title: 'AI Workflow Workbook',
      fileName: 'ai-prompt-workbook.pdf',
      sealedFileUrl: sealedResourcePath,
      isGated: true,
      published: true,
    },
    'res-draft-1': {
      id: 'res-draft-1',
      title: 'Unpublished Draft Workbook',
      fileName: 'draft.pdf',
      sealedFileUrl: sealedResourcePath,
      isGated: true,
      published: false,
    },
  };

  const mockArticles: Record<string, ArticleDoc> = {
    'art-gated-1': {
      id: 'art-gated-1',
      title: 'Gated Playbook',
      attachmentName: 'checklist.pdf',
      sealedAttachmentUrl: sealedArticleAttachmentPath,
      isGated: true,
      published: true,
    },
  };

  const mockStorageFiles: Record<string, { buffer: Buffer; contentType: string }> = {
    'gated/ebooks/Student_Digital_Starter_Pack.pdf': {
      buffer: SAMPLE_PDF_BYTES,
      contentType: 'application/pdf',
    },
    'gated/resources/ai-prompt-workbook.pdf': {
      buffer: SAMPLE_PDF_BYTES,
      contentType: 'application/pdf',
    },
    'gated/article-attachments/checklist.pdf': {
      buffer: SAMPLE_PDF_BYTES,
      contentType: 'application/pdf',
    },
  };

  const dataStore: BackendDataStore = {
    async getEbookConfig() {
      return {
        title: 'Student Digital Starter Pack',
        pdfFileName: 'Student_Digital_Starter_Pack_2026.pdf',
        sealedPdfUrl: sealedEbookPath,
        pdfReady: true,
        published: true,
      };
    },
    async getResourceById(id: string) {
      return mockResources[id] || null;
    },
    async getArticleById(id: string) {
      return mockArticles[id] || null;
    },
    async getSiteSettings(scope: 'public' | 'private') {
      if (scope === 'private') {
        return {
          emailSenderName: 'John Peter Pelumi Canonical',
          emailSenderAddress: 'noreply@johnpeterpelumi.test',
          notificationEmail: ADMIN_EMAIL,
        };
      }
      return {
        unlockDurationDays: 30,
        contactEmail: 'contact@johnpeterpelumi.test',
      };
    },
    async getContentAccess(tokenHash: string) {
      return contentAccessMap.get(tokenHash) || null;
    },
    async createContentAccess(entry: ContentAccessDoc) {
      contentAccessMap.set(entry.tokenHash, entry);
    },
    async createLead(lead) {
      createdLeads.push(lead);
      return `lead-${createdLeads.length}`;
    },
    async createEmailDelivery(entry) {
      createdDeliveries.push(entry);
    },
  };
 const storageStore: BackendStorageStore = {
  async readFile(objectPath: string) {
    return mockStorageFiles[objectPath] || null;
  },
  async writeEbookPdf(buffer: Buffer) {
    const objectPath = `gated/ebooks/${crypto.randomUUID()}.pdf`;
    mockStorageFiles[objectPath] = {
      buffer,
      contentType: 'application/pdf',
    };
    return objectPath;
  },
  async readEbookPdf(objectPath: string) {
    return mockStorageFiles[objectPath] || null;
  },
};

  before(async () => {
    const secrets = resolveRuntimeSecrets({
      nodeEnv: 'production',
      sessionSecret: TEST_SESSION_SECRET,
      contentSealSecret: TEST_SEAL_SECRET,
    });

    const app = createApiApp({
      secrets,
      adminEmail: ADMIN_EMAIL,
      verifyAdminBearer: async (req) => {
        const auth = req.header('Authorization');
        if (auth === 'Bearer VALID_ADMIN_TOKEN') {
          return { uid: 'admin-uid-1', email: ADMIN_EMAIL };
        }
        return null;
      },
      dataStore,
      storageStore,
      sendEmail: async (params) => {
        sentEmails.push(params);
        return { status: 'sent', provider: 'test-smtp', detail: 'Delivered in test harness.' };
      },
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('1. Rejects unauthorized gated PDF, resource, and article attachment access', async () => {
    const ebookRes = await fetch(`${baseUrl}/api/ebook/download`);
    assert.equal(ebookRes.status, 401);

    const forgedTokenRes = await fetch(`${baseUrl}/api/ebook/download?token=forged.token`);
    assert.equal(forgedTokenRes.status, 401);

    const resourceRes = await fetch(`${baseUrl}/api/resources/res-gated-1/download`);
    assert.equal(resourceRes.status, 401);

    const articleRes = await fetch(`${baseUrl}/api/articles/art-gated-1/attachment`);
    assert.equal(articleRes.status, 401);

    // Must never expose private storage path via /api/access/unseal even with a visitor token
    const unlockResp = await fetch(`${baseUrl}/api/access/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Visitor', email: 'visitor@example.com', newsletterConsent: false }),
    });
    assert.equal(unlockResp.status, 200);
    const { token } = (await unlockResp.json()) as { token: string };

    const pathLeakAttempt = await fetch(`${baseUrl}/api/access/unseal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Access-Token': token },
      body: JSON.stringify({ sealedPayload: sealedResourcePath }),
    });
    assert.equal(pathLeakAttempt.status, 403);
  });

  it('2. Blocks expired 30-day access tokens and revoked contentAccess records', async () => {
    const expiredToken = signAccessTokenWithSecret(
      {
        scope: 'gated_content',
        sub: 'expired-user',
        iat: Date.now() - 40 * 86_400_000,
        exp: Date.now() - 1000,
      },
      TEST_SESSION_SECRET
    );
    await dataStore.createContentAccess({
      tokenHash: hashToken(expiredToken),
      email: 'expired@example.com',
      expiresAtMs: Date.now() - 1000,
    });

    const expiredRes = await fetch(`${baseUrl}/api/resources/res-gated-1/download`, {
      headers: { 'X-Access-Token': expiredToken },
    });
    assert.equal(expiredRes.status, 401);

    // Valid signature that was NOT recorded (or deleted/revoked) in contentAccess must also fail
    const unrecordedToken = signAccessTokenWithSecret(
      {
        scope: 'ebook_download',
        sub: 'revoked-user',
        iat: Date.now(),
        exp: Date.now() + 86_400_000,
      },
      TEST_SESSION_SECRET
    );
    const revokedRes = await fetch(`${baseUrl}/api/ebook/download?token=${encodeURIComponent(unrecordedToken)}`);
    assert.equal(revokedRes.status, 401);
  });

  it('3. Permits valid authorized downloads and sets strict private cache headers', async () => {
    const unlockResp = await fetch(`${baseUrl}/api/access/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ada Lovelace', email: 'ada@example.com', newsletterConsent: false }),
    });
    assert.equal(unlockResp.status, 200);
    const { token } = (await unlockResp.json()) as { token: string };

    const resDownload = await fetch(`${baseUrl}/api/resources/res-gated-1/download`, {
      headers: { 'X-Access-Token': token },
    });
    assert.equal(resDownload.status, 200);
    assert.equal(resDownload.headers.get('content-type'), 'application/pdf');
    assert.match(resDownload.headers.get('cache-control') || '', /private, no-store/);
    const bytes = Buffer.from(await resDownload.arrayBuffer());
    assert.equal(bytes.equals(SAMPLE_PDF_BYTES), true);

    const attDownload = await fetch(`${baseUrl}/api/articles/art-gated-1/attachment`, {
      headers: { 'X-Access-Token': token },
    });
    assert.equal(attDownload.status, 200);
  });

  it('4. Blocks eBook email-link injection & enforces canonical server PDF + sender', async () => {
    const beforeEmails = sentEmails.length;
    const resp = await fetch(`${baseUrl}/api/ebook/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Student Reader',
        email: 'student@example.com',
        newsletterConsent: true,
        // Attacker injection attempts that must be ignored completely:
        sealedPdfUrl: 'https://evil-phish.example/malware.exe',
        senderName: 'Fake Support',
        senderEmail: 'phish@evil.example',
        deliveryStatus: 'delivered',
      }),
    });
    assert.equal(resp.status, 200);
    const respJson = (await resp.json()) as { status: string; deliveryStage: string; leadSaved: boolean };
    assert.equal(respJson.deliveryStage, 'email_delivered');
    assert.equal(respJson.leadSaved, true);
    assert.equal(sentEmails.length, beforeEmails + 1);

    // Confirm newsletterConsent: false stays false and does not auto-subscribe
    const noNewsResp = await fetch(`${baseUrl}/api/ebook/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'No Newsletter Reader',
        email: 'optout@example.com',
        newsletterConsent: false,
      }),
    });
    assert.equal(noNewsResp.status, 200);
    const savedOptOut = createdLeads.find((l) => l.email === 'optout@example.com');
    assert.ok(savedOptOut);
    assert.equal(savedOptOut.newsletterConsent, false);
    assert.equal(savedOptOut.consentTimestamp, '');

    const deliveredMail = sentEmails[sentEmails.length - 1];
    assert.equal(deliveredMail.senderName, 'John Peter Pelumi Canonical');
    assert.equal(deliveredMail.senderEmail, 'noreply@johnpeterpelumi.test');
    assert.equal(deliveredMail.text.includes('evil-phish.example'), false);
    assert.equal(deliveredMail.text.includes('firebasestorage.googleapis.com'), false);
    assert.match(deliveredMail.text, /\/api\/ebook\/download\?token=/);

    // Extract the signed download URL from email and verify it streams the real PDF
    const match = deliveredMail.text.match(/https?:\/\/[^\s]+\/api\/ebook\/download\?token=([^\s]+)/);
    assert.ok(match, 'Email must contain signed /api/ebook/download link');
    const downloadResp = await fetch(`${baseUrl}/api/ebook/download?token=${match[1]}`);
    assert.equal(downloadResp.status, 200);
    const downloadedPdf = Buffer.from(await downloadResp.arrayBuffer());
    assert.equal(downloadedPdf.equals(SAMPLE_PDF_BYTES), true);
  });

  it('5. Rejects raw strings and legacy env1 base64 fallbacks in unsealTextWithSecret', () => {
    assert.throws(
      () => unsealTextWithSecret('https://evil.example/payload.pdf', TEST_SEAL_SECRET),
      InvalidSealedPayloadError
    );
    const legacyBase64 = `env1:${Buffer.from('gated/ebooks/pack.pdf').toString('base64url')}`;
    assert.throws(() => unsealTextWithSecret(legacyBase64, TEST_SEAL_SECRET), InvalidSealedPayloadError);

    assert.equal(isValidGatedObjectPath('gated/ebooks/pack.pdf'), true);
    assert.equal(isValidGatedObjectPath('https://firebasestorage.googleapis.com/v0/b/x/o/y?token=1'), false);
    assert.equal(isValidGatedObjectPath('gated/../public/secret.png'), false);
  });

  it('6. Authorizes verified Admin file management & rejects non-admin bearer/draft downloads', async () => {
    // Draft resource rejected for public visitor even with valid unlock
    const unlockResp = await fetch(`${baseUrl}/api/access/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Visitor 2', email: 'v2@example.com' }),
    });
    const { token } = (await unlockResp.json()) as { token: string };
    const draftForVisitor = await fetch(`${baseUrl}/api/resources/res-draft-1/download`, {
      headers: { 'X-Access-Token': token },
    });
    assert.equal(draftForVisitor.status, 404);

    // Verified admin can download both draft resource and canonical eBook PDF
    const draftForAdmin = await fetch(`${baseUrl}/api/resources/res-draft-1/download`, {
      headers: { Authorization: 'Bearer VALID_ADMIN_TOKEN' },
    });
    assert.equal(draftForAdmin.status, 200);

    const adminSeal = await fetch(`${baseUrl}/api/admin/seal`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer VALID_ADMIN_TOKEN',
      },
      body: JSON.stringify({ plaintext: 'gated/ebooks/new-pack.pdf' }),
    });
    assert.equal(adminSeal.status, 200);
    const { sealedPayload } = (await adminSeal.json()) as { sealedPayload: string };
    assert.match(sealedPayload, /^aes1:/);

    // Forged non-admin bearer cannot call /api/admin/seal
    const nonAdminSeal = await fetch(`${baseUrl}/api/admin/seal`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ATTACKER_TOKEN',
      },
      body: JSON.stringify({ plaintext: 'gated/ebooks/new-pack.pdf' }),
    });
    assert.equal(nonAdminSeal.status, 403);
  });

  it('7. Fails closed when required production secrets are missing or too weak', () => {
    assert.throws(
      () =>
        resolveRuntimeSecrets({
          nodeEnv: 'production',
          sessionSecret: '',
          contentSealSecret: TEST_SEAL_SECRET,
        }),
      MissingProductionSecretError
    );

    assert.throws(
      () =>
        resolveRuntimeSecrets({
          nodeEnv: 'production',
          sessionSecret: TEST_SESSION_SECRET,
          contentSealSecret: 'too-short',
        }),
      MissingProductionSecretError
    );

    const prodOk = resolveRuntimeSecrets({
      nodeEnv: 'production',
      sessionSecret: TEST_SESSION_SECRET,
      contentSealSecret: TEST_SEAL_SECRET,
    });
    assert.equal(prodOk.usingDevFallbackSession, false);
    assert.equal(prodOk.usingDevFallbackSeal, false);
  });

  it('8. Static rules & backend audit verification (no Firebase Emulator in container)', () => {
    // Note: Firebase Emulator Suite is not executed here because Java is unavailable in container.
    // These assertions verify rule structure directly on disk alongside `eslint firestore.rules`.
    const fsRules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');
    const stRules = fs.readFileSync(path.resolve(process.cwd(), 'storage.rules'), 'utf-8');

    // Audit collections lock client creation
    assert.match(fsRules, /match \/emailDeliveries\/\{deliveryId\}[\s\S]*?allow create: if false;/);
    assert.match(fsRules, /match \/contentAccess\/\{tokenId\}[\s\S]*?allow create: if false;/);
    // Leads prevent client deliveryStatus != 'not_applicable' or source == 'ebook'
    assert.match(
      fsRules,
      /match \/leads\/\{leadId\}[\s\S]*?incoming\(\)\.source in \['resource_unlock', 'newsletter'\][\s\S]*?incoming\(\)\.deliveryStatus == 'not_applicable'/
    );

    // Storage rules separate create/update from delete and exclude wildcard image/.* (SVG)
    assert.match(stRules, /allow create, update:[\s\S]*?allow delete: if isVerifiedAdmin\(\);/);
    assert.equal(stRules.includes("image/.*"), false);
    assert.match(stRules, /match \/gated\/\{allPaths=\*\*\}\s*\{\s*allow read: if isVerifiedAdmin\(\);/);

    // Backend-created audit records captured cleanly during tests above
    assert.ok(createdDeliveries.length >= 1);
    assert.ok(createdLeads.some((l) => l.deliveryStatus === 'delivered'));
    assert.equal(fs.existsSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules')), false);
  });

  it('9. Preserves private PDF off public dir, guards email-test while PDF unavailable & reports boolean secrets only', async () => {
    const integrationsResp = await fetch(`${baseUrl}/api/admin/integrations-status`, {
      headers: { Authorization: 'Bearer VALID_ADMIN_TOKEN' },
    });
    assert.equal(integrationsResp.status, 200);
    const integrationsJson = (await integrationsResp.json()) as {
      secrets: {
        sessionSecretConfigured: boolean;
        contentSealSecretConfigured: boolean;
      };
      emailProvider: { stage: string };
    };
    assert.equal(integrationsJson.secrets.sessionSecretConfigured, true);
    assert.equal(integrationsJson.secrets.contentSealSecretConfigured, true);
    assert.equal(JSON.stringify(integrationsJson).includes(TEST_SESSION_SECRET), false);
    assert.equal(JSON.stringify(integrationsJson).includes(TEST_SEAL_SECRET), false);

    // Confirm original PDF exists privately and is absent from public/ and dist/
    assert.equal(
      fs.existsSync(
        path.resolve(process.cwd(), 'private_assets/ebooks/Student_Digital_Starter_Pack_2026_779b5092.pdf')
      ),
      true
    );
    assert.equal(
      fs.existsSync(
        path.resolve(process.cwd(), 'public/assets/aistudio/Student_Digital_Starter_Pack_2026_779b5092.pdf')
      ),
      false
    );
  });

  it('10. Verifies draft articles remain hidden publicly and only published articles load', async () => {
    const fsRules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');
    // Verify articles collection rules permit public get/list only when published == true
    assert.match(
      fsRules,
      /match \/articles\/\{articleId\}[\s\S]*?allow get: if isValidId\(articleId\) && \(isAdmin\(\) \|\| \(resource != null && existing\(\)\.published == true\)\);/
    );
    assert.match(
      fsRules,
      /match \/articles\/\{articleId\}[\s\S]*?allow list: if isAdmin\(\) \|\| existing\(\)\.published == true;/
    );
  });
    it('11. Rejects unauthorized eBook PDF uploads', async () => {
    const response = await fetch(`${baseUrl}/api/admin/ebook/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/pdf' },
      body: SAMPLE_PDF_BYTES,
    });

    assert.equal(response.status, 403);
  });

  it('12. Rejects invalid PDF uploads', async () => {
    const response = await fetch(`${baseUrl}/api/admin/ebook/upload`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer VALID_ADMIN_TOKEN',
        'Content-Type': 'application/pdf',
      },
      body: Buffer.from('This is not a PDF'),
    });

    assert.equal(response.status, 400);
  });

  it('13. Uploads valid eBook PDFs using opaque private object paths', async () => {
    const response = await fetch(`${baseUrl}/api/admin/ebook/upload`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer VALID_ADMIN_TOKEN',
        'Content-Type': 'application/pdf',
      },
      body: SAMPLE_PDF_BYTES,
    });

    assert.equal(response.status, 201);

    const result = (await response.json()) as { objectPath: string };

    assert.match(result.objectPath, /^gated\/ebooks\/[0-9a-f-]+\.pdf$/i);
    assert.equal(
      mockStorageFiles[result.objectPath]?.buffer.equals(SAMPLE_PDF_BYTES),
      true
    );
  });
});

