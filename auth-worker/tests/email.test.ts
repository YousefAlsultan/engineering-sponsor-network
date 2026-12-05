import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendAccountCode } from '../src/email.ts';

test('Cloudflare email adapter sends one code to one recipient', async () => {
  let sent: EmailMessage | EmailMessageBuilder | undefined;
  const binding: Cloudflare.Env['AUTH_EMAIL'] = {send: async message => {sent=message;return {messageId:'test-only'};}};
  await sendAccountCode(binding,{enabled:true,recipient:'test@example.com',code:'012345',purpose:'verify-email'});
  assert.ok(sent && 'subject' in sent);
  assert.equal(sent.to,'test@example.com');
  assert.deepEqual(sent.from,{email:'no-reply@sponsierra.com',name:'SponSierra'});
  assert.ok(sent.text?.includes('012345'));
  assert.ok(sent.html?.includes('012345'));
});

test('disabled delivery and invalid input cannot send; provider failures are redacted', async () => {
  let calls=0;
  const binding: Cloudflare.Env['AUTH_EMAIL'] = {send:async()=>{calls++;throw new Error('private provider failure');}};
  const valid={enabled:true,recipient:'test@example.com',code:'012345',purpose:'recover-account' as const};
  await assert.rejects(sendAccountCode(binding,{...valid,enabled:false}),/not configured/);
  await assert.rejects(sendAccountCode(binding,{...valid,recipient:'a@example.com,b@example.com'}),/valid email/);
  await assert.rejects(sendAccountCode(binding,{...valid,code:'<1234>'}),/Invalid verification/);
  assert.equal(calls,0);
  await assert.rejects(sendAccountCode(binding,valid),{message:'The verification email could not be sent. Please try again later.'});
  assert.equal(calls,1);
});
