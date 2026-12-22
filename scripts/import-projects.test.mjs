import test from 'node:test';
import assert from 'node:assert/strict';
import { scanText } from './secret-scan.mjs';
import { matches } from './import-projects.mjs';

test('credential shapes are caught, documentation placeholders are not', () => {
  assert.deepEqual(scanText('GOOGLE_API_KEY=AIza' + 'x'.repeat(35)), ['Google API key']);
  assert.deepEqual(scanText('T=vercel_blob_rw_' + 'abc123_def456'), ['Vercel Blob token']);
  assert.deepEqual(scanText('GOOGLE_API_KEY=your_new_key\n-----BEGIN PRIVATE KEY-----...'), []);
});

test('manifest rules match folders, globs and everything', () => {
  assert.ok(matches('docs/archive/a.md', 'docs/archive/'));
  assert.ok(matches('et-telecalling.html', 'et-*.html'));
  assert.ok(!matches('ET_Study/index.html', 'et-*.html'));
  assert.ok(matches('any/file', '*'));
});
