import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.ts';
test('staging never accepts credentials or issues a session', async () => {
  const response = worker.fetch(new Request('https://auth.invalid/api/auth/sign-up/email', {method:'POST', body:'sensitive input'}));
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body=await response.json();
  assert.ok(body && typeof body==='object' && 'registrationEnabled' in body);
  assert.equal(body.registrationEnabled, false);
  const health = worker.fetch(new Request('https://auth.invalid/health'));
  assert.equal(health.status, 200);
  const status=await health.json();
  assert.ok(status && typeof status==='object' && 'ready' in status);
  assert.equal(status.ready, false);
});
