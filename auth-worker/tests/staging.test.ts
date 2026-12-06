import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.ts';
import {environment} from './environment.ts';

test('owner trial blocks unapproved signup before creating records or sending email',async t=>{
 const fixture=await environment();t.after(fixture.close);
 const env={...fixture.env,REGISTRATION_MODE:'owner-test',ADMIN_EMAIL:'owner@example.com',REGISTRATION_EMAILS:' student@example.edu '};
 const request=(email:string)=>new Request(env.AUTH_ORIGIN+'/api/auth/sign-up/email',{method:'POST',headers:{origin:env.AUTH_ORIGIN,'content-type':'application/json'},body:JSON.stringify({email,name:'Trial',password:'Local test phrase 123',passwordConfirmation:'different'})});
 const rejected=await worker.fetch(request('visitor@example.com'),env);
 assert.equal(rejected.status,403);assert.equal(rejected.headers.get('set-cookie'),null);
 const owner=await worker.fetch(request('owner@example.com'),env);assert.equal(owner.status,400);
 const student=await worker.fetch(request('STUDENT@example.edu'),env);assert.equal(student.status,400,'additional approved recipient passes the signup gate');
 const domainPeer=await worker.fetch(request('another@example.edu'),env);assert.equal(domainPeer.status,403,'approval is for the exact address, not its entire domain');
 const row=await env.DB.prepare('SELECT count(*) AS count FROM auth_users').first();assert.equal(row?.count,0);
 const status=await (await worker.fetch(new Request(env.AUTH_ORIGIN+'/api/status'),env)).json();assert.equal((status as {registrationMode:string}).registrationMode,'owner-test');
});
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
