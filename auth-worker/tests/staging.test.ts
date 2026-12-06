import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.ts';
import {environment} from './environment.ts';
test('disabled staging never accepts credentials or issues a session', async t => {
  const fixture=await environment();t.after(fixture.close);const env={...fixture.env,AUTH_ENABLED:'false'};
  const response = await worker.fetch(new Request('https://auth.invalid/api/auth/sign-up/email', {method:'POST', body:'sensitive input'}),env);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body=await response.json();
  assert.ok(body && typeof body==='object' && 'error' in body);
  const health = await worker.fetch(new Request('https://auth.invalid/api/status'),env);
  assert.equal(health.status, 200);
  const status=await health.json();
  assert.ok(status && typeof status==='object' && 'ready' in status);
  assert.equal(status.ready, false);
});
