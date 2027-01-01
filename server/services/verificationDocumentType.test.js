import test from 'node:test';
import assert from 'node:assert/strict';
import { detectVerificationDocumentType } from './verificationDocumentType.js';

test('detects supported verification document formats from their bytes', () => {
  const pdf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\nstartxref\n0\n%%EOF\n');
  const jpeg = Buffer.from([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
    0x00, 0xff, 0xd9
  ]);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/n0cAAAAASUVORK5CYII=', 'base64');

  assert.deepEqual(detectVerificationDocumentType(pdf), { mimeType: 'application/pdf', extension: 'pdf' });
  assert.deepEqual(detectVerificationDocumentType(jpeg), { mimeType: 'image/jpeg', extension: 'jpg' });
  assert.deepEqual(detectVerificationDocumentType(png), { mimeType: 'image/png', extension: 'png' });
});

test('rejects unsupported, truncated, and malformed claimed document data', () => {
  assert.equal(detectVerificationDocumentType(Buffer.from('not a PDF')), null);
  assert.equal(detectVerificationDocumentType(Buffer.from('%PDF-1.7 without an EOF marker')), null);
  assert.equal(detectVerificationDocumentType(Buffer.from('%PDF-1.7\nfake\n%%EOF\n')), null);
  assert.equal(detectVerificationDocumentType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), null);
  assert.equal(detectVerificationDocumentType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), null);
});
