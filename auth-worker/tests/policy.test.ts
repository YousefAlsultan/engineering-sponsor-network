import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePassphrase } from '../src/policy.ts';
import {isCommonPassphrase} from '../src/blocklist.ts';

test('length, confirmation and requested character restrictions', () => {
  assert.ok(validatePassphrase('short'));
  assert.ok(validatePassphrase('a'.repeat(11)));
  assert.equal(validatePassphrase('a'.repeat(12)), null);
  assert.equal(validatePassphrase('a long passphrase', 'a long passphrase'), null);
  assert.ok(validatePassphrase('a long passphrase', 'a long passphrase '));
  for (const value of ['a long passphrase😀', 'a long passphrase١', 'a long passphrase\n', ' '.repeat(12), 'a'.repeat(129)]) assert.ok(validatePassphrase(value));
  assert.equal(validatePassphrase('a'.repeat(128)), null);
});
test('common passphrases are blocked locally without an external service',async()=>{
  assert.equal(await isCommonPassphrase('PasswordPassword'),true);
  assert.equal(await isCommonPassphrase('SponSierra2026'),true);
  assert.equal(await isCommonPassphrase('A distinctive mountain airship 92'),false);
});
