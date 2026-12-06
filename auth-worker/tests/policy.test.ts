import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePassphrase } from '../src/policy.ts';
import {isCommonPassphrase} from '../src/blocklist.ts';

test('length, confirmation and requested character restrictions', () => {
  assert.ok(validatePassphrase('short'));
  assert.ok(validatePassphrase('a'.repeat(11)));
  assert.ok(validatePassphrase('a'.repeat(12)));
  assert.equal(validatePassphrase('Long code 7!', 'Long code 7!'), null);
  assert.ok(validatePassphrase('Long code 7!', 'Long code 7! '));
  assert.ok(validatePassphrase('No digits here!'));
  assert.ok(validatePassphrase('No special character 7'));
  assert.ok(validatePassphrase('1234567890!@'));
  for (const value of ['a long passphrase😀', 'a long passphrase١', 'a long passphrase\n', ' '.repeat(12), 'a'.repeat(129)]) assert.ok(validatePassphrase(value));
  assert.equal(validatePassphrase('a'.repeat(126)+'7!'), null);
});
test('common passphrases are blocked locally without an external service',async()=>{
  assert.equal(await isCommonPassphrase('PasswordPassword'),true);
  assert.equal(await isCommonPassphrase('SponSierra2026'),true);
  assert.equal(await isCommonPassphrase('A distinctive mountain airship 92'),false);
});
