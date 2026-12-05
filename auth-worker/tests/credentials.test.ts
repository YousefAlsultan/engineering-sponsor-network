import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCredentialDigest, verifyCredentialDigest } from '../src/credentials.ts';

test('salted credential digests verify exactly and never silently trim', async () => {
  const value = 'sample passphrase for testing';
  const first = await createCredentialDigest(value);
  const second = await createCredentialDigest(value);
  assert.notEqual(first, second);
  assert.ok(!first.includes(value));
  assert.equal(await verifyCredentialDigest(value, first), true);
  assert.equal(await verifyCredentialDigest(value + ' ', first), false);
  assert.equal(await verifyCredentialDigest('wrong passphrase value', first), false);
  assert.equal(await verifyCredentialDigest(value, first.replace('32768', '999999999')), false);
  assert.equal(await verifyCredentialDigest(value, 'malformed'), false);
});
