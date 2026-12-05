import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePassphrase, isCompromised } from '../src/policy.ts';

test('length, confirmation and requested character restrictions', () => {
  assert.ok(validatePassphrase('short'));
  assert.ok(validatePassphrase('a'.repeat(11)));
  assert.equal(validatePassphrase('a'.repeat(12)), null);
  assert.equal(validatePassphrase('a long passphrase', 'a long passphrase'), null);
  assert.ok(validatePassphrase('a long passphrase', 'a long passphrase '));
  for (const value of ['a long passphrase😀', 'a long passphrase١', 'a long passphrase\n', ' '.repeat(12), 'a'.repeat(129)]) assert.ok(validatePassphrase(value));
  assert.equal(validatePassphrase('a'.repeat(128)), null);
});
test('breach lookup sends only prefix, rejects matching breach, ignores padding', async () => {
  const value = 'a long test passphrase';
  const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(value));
  const hex = Buffer.from(bytes).toString('hex').toUpperCase();
  const stub: typeof fetch = async (url, options) => {
    assert.equal(String(url), `https://api.pwnedpasswords.com/range/${hex.slice(0,5)}`);
    assert.equal(options?.body, undefined);
    return new Response(`${hex.slice(5)}:23`);
  };
  assert.equal(await isCompromised(value, stub), true);
  assert.equal(await isCompromised(value, async () => new Response(`${hex.slice(5)}:0`)), false);
  await assert.rejects(isCompromised(value, async () => new Response('', {status:503})));
});
