import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {environment} from './environment.ts';
import {handleRequest as sourceHandler} from '../src/service.ts';
let handleRequest=sourceHandler;
if(process.env.SPONSIERRA_TEST_BUNDLE==='1'){
  const {default:worker}=await import('../../.local/worker-bundle/index.js');
  handleRequest=(request,env,mail)=>worker.fetch(request,{...env,AUTH_EMAIL:{send:async value=>{await mail({email:value.to,otp:value.text.match(/\b[0-9]{6}\b/)[0],type:value.text.includes('recovery')?'forget-password':'email-verification'});return {messageId:'local-bundled-test'};}}});
}

// Independent RFC 6238 generator for authenticator interoperability checks.
function totp(uri,offset=0){const value=new URL(uri).searchParams.get('secret');const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits='';for(const c of value.toUpperCase().replace(/=/g,''))bits+=alphabet.indexOf(c).toString(2).padStart(5,'0');const secret=Buffer.from(bits.match(/.{8}/g).map(b=>parseInt(b,2)));const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)+offset));const h=createHmac('sha1',secret).update(counter).digest(),i=h[19]&15;return ((h.readUInt32BE(i)&0x7fffffff)%1000000).toString().padStart(6,'0');}
function browser(env,mail){let cookies={};return {async call(path,input,method=input?'POST':'GET'){
  const request=new Request(env.AUTH_ORIGIN+path,{method,headers:{origin:env.AUTH_ORIGIN,'content-type':'application/json',cookie:Object.entries(cookies).map(([k,v])=>k+'='+v).join(';'),'cf-connecting-ip':'127.0.0.1'},...(input?{body:JSON.stringify(input)}:{})});
  const response=await handleRequest(request,env,mail);
  for(const value of response.headers.getSetCookie()){const [pair]=value.split(';'),index=pair.indexOf('=');cookies[pair.slice(0,index)]=pair.slice(index+1);}
  const data=await response.json();return {response,data};
},raw:(path,method,body)=>handleRequest(new Request(env.AUTH_ORIGIN+path,{method,headers:{origin:env.AUTH_ORIGIN,'content-type':'image/jpeg',cookie:Object.entries(cookies).map(([k,v])=>k+'='+v).join(';')},...(body?{body}:{})}),env,mail),snapshot:()=>({...cookies}),restore:value=>{cookies={...value};}};}

test('registration, optional TOTP with enforced opt-in, sessions, recovery and data isolation',async t=>{
  const {env,close}=await environment();t.after(close);const messages=[];const mail=async data=>{messages.push(data);};
  const first=browser(env,mail),second=browser(env,mail);const email='first@example.com',password='Twelve sunny mountains 42!';
  let result=await first.call('/api/auth/sign-up/email',{name:'First',email,password,passwordConfirmation:'wrong'});assert.equal(result.response.status,400);
  result=await first.call('/api/auth/sign-up/email',{name:'First',email,password,passwordConfirmation:password});assert.equal(result.response.status,200,JSON.stringify(result.data));assert.equal(result.data.token,undefined);
  assert.equal(messages.length,1,'verification email must be dispatched');
  result=await first.call('/api/auth/sign-in/email',{email,password});assert.equal(result.response.status,403,'unverified email cannot sign in');
  const verify=messages.at(-1).otp;
  result=await first.call('/api/auth/email-otp/verify-email',{email,otp:'999999'});assert.notEqual(result.response.status,200);
  result=await first.call('/api/auth/email-otp/verify-email',{email,otp:verify});assert.equal(result.response.status,200,JSON.stringify(result.data));
  result=await first.call('/api/auth/sign-in/email',{email,password});assert.equal(result.response.status,200,JSON.stringify(result.data));
  result=await first.call('/api/data/student_profiles');assert.equal(result.response.status,200,'verified account without two-factor can access its profile');
  result=await first.call('/api/session');assert.equal(result.data.state,'ready');
  const preMfa=first.snapshot();
  result=await first.call('/api/auth/two-factor/enable',{password,method:'totp'});assert.equal(result.response.status,200,JSON.stringify(result.data));
  const uri=result.data.totpURI,codes=result.data.backupCodes;assert.ok(uri?.startsWith('otpauth://'));assert.equal(codes.length,10);
  const enrollmentCode=totp(uri);
  result=await first.call('/api/auth/two-factor/verify-totp',{code:enrollmentCode});assert.equal(result.response.status,200,JSON.stringify(result.data));assert.equal(result.data.token,undefined);
  result=await first.call('/api/data/student_profiles');assert.equal(result.response.status,200,JSON.stringify(result.data));const id=result.data.data[0].user_id;
  result=await first.call('/api/data/student_profiles',{values:{display_name:'First student',university:'Example University',organization:'Example Team'},filters:{user_id:'someone-else'}},'PATCH');assert.equal(result.response.status,200);
  const affiliations=await env.DB.prepare('SELECT kind FROM affiliations WHERE user_id=?').bind(id).all();assert.equal(affiliations.results.length,2);
  result=await first.call('/api/data/student_memberships');assert.equal(result.data.data[0].tier,'free');
  result=await first.call('/api/admin/summary');assert.equal(result.response.status,403);
  // Real local R2 binding: bytes round-trip and removed objects are reclaimed.
  const photoKey=`${id}/avatar-${crypto.randomUUID()}.jpg`,photoPath='/api/media/'+photoKey;
  const photoBytes=new Uint8Array([255,216,255,224,1,2,3,4,255,217]);
  let media=await first.raw(photoPath,'PUT',photoBytes);assert.equal(media.status,200,await media.text());
  result=await first.call('/api/data/student_profiles',{values:{avatar_url:photoPath},filters:{avatar_url:'',banner_url:''}},'PATCH');assert.equal(result.response.status,200,JSON.stringify(result.data));
  media=await first.raw(photoPath,'GET');assert.equal(media.status,200);assert.deepEqual(new Uint8Array(await media.arrayBuffer()),photoBytes);
  result=await first.call('/api/media',{keys:[photoKey]},'DELETE');assert.equal(result.response.status,409,'active picture cannot be deleted');
  result=await first.call('/api/data/student_profiles',{values:{avatar_url:''},filters:{avatar_url:photoPath,banner_url:''}},'PATCH');assert.equal(result.response.status,200);
  assert.equal(await env.MEDIA.head(photoKey),null,'removed picture is physically deleted from R2');
  media=await first.raw('/api/media/another-account/avatar-'+crypto.randomUUID()+'.jpg','PUT',photoBytes);assert.equal(media.status,400);
  result=await first.call('/api/data/saved_sponsors',{values:{user_id:'another-account',sponsor_id:'sponsor-1'}});assert.equal(result.response.status,200);
  result=await first.call('/api/data/saved_sponsors');assert.equal(result.data.data[0].sponsor_id,'sponsor-1');
  result=await first.call('/api/rpc/submit_software_feedback',{submission_id:crypto.randomUUID(),feedback_title:'Local audit',feedback_category:'Suggestion',feedback_message:'A local test of feedback persistence.'});assert.equal(result.response.status,200);
  assert.equal((await env.DB.prepare('SELECT count(*) AS n FROM software_feedback WHERE user_id=?').bind(id).first()).n,1);
  const enrolled=first.snapshot();first.restore(preMfa);result=await first.call('/api/data/student_profiles');assert.equal(result.response.status,401,'old password-only session must remain untrusted after enrollment');first.restore(enrolled);
  const digest=await env.DB.prepare('SELECT credential_digest FROM auth_accounts WHERE userId=?').bind(id).first();assert.ok(digest.credential_digest.startsWith('scrypt-v1$'));assert.ok(!digest.credential_digest.includes(password));
  const factors=await env.DB.prepare('SELECT secret,backupCodes FROM twoFactor WHERE userId=?').bind(id).first();assert.ok(!factors.secret.includes(new URL(uri).searchParams.get('secret')));assert.ok(!factors.backupCodes.includes(codes[0]));
  await first.call('/api/auth/sign-out',{});result=await first.call('/api/data/student_profiles');assert.equal(result.response.status,401);
  result=await first.call('/api/auth/sign-in/email',{email,password});assert.equal(result.data.twoFactorRedirect,true);
  result=await first.call('/api/auth/two-factor/verify-totp',{code:enrollmentCode});assert.notEqual(result.response.status,200,'same TOTP cannot be replayed in a new challenge');
  // A fresh sign-in challenge plus a recovery code is allowed once.
  await first.call('/api/auth/sign-in/email',{email,password});result=await first.call('/api/auth/two-factor/verify-backup-code',{code:codes[0]});assert.equal(result.response.status,200,JSON.stringify(result.data));
  result=await first.call('/api/data/student_profiles');assert.equal(result.response.status,200);
  await first.call('/api/auth/sign-out',{});await first.call('/api/auth/sign-in/email',{email,password});result=await first.call('/api/auth/two-factor/verify-backup-code',{code:codes[0]});assert.notEqual(result.response.status,200);
  // Independent second account cannot access the first account's private rows.
  await env.DB.prepare('DELETE FROM request_limits').run();await env.DB.prepare('DELETE FROM auth_rate_limits').run();
  await first.call('/api/auth/sign-in/email',{email,password});await first.call('/api/auth/two-factor/verify-backup-code',{code:codes[1]});
  const email2='second@example.com';result=await second.call('/api/auth/sign-up/email',{name:'Second',email:email2,password,passwordConfirmation:password});assert.equal(result.response.status,200,JSON.stringify(result.data));
  await second.call('/api/auth/email-otp/verify-email',{email:email2,otp:messages.at(-1).otp});await second.call('/api/auth/sign-in/email',{email:email2,password});
  const setup=await second.call('/api/auth/two-factor/enable',{password});assert.equal(setup.response.status,200,JSON.stringify(setup.data));await second.call('/api/auth/two-factor/verify-totp',{code:totp(setup.data.totpURI)});
  result=await second.call('/api/data/student_profiles');assert.notEqual(result.data.data[0].user_id,id);assert.notEqual(result.data.data[0].display_name,'First student');
  // Email recovery changes credentials, revokes sessions and still requires MFA.
  await env.DB.prepare('DELETE FROM request_limits').run();await env.DB.prepare('DELETE FROM auth_rate_limits').run();
  result=await first.call('/api/auth/email-otp/request-password-reset',{email});assert.equal(result.response.status,200,JSON.stringify(result.data));
  const next='Another sunny passphrase 97!';result=await first.call('/api/auth/email-otp/reset-password',{email,otp:messages.at(-1).otp,password:next,passwordConfirmation:next});assert.equal(result.response.status,200,JSON.stringify(result.data));
  result=await first.call('/api/data/student_profiles');assert.equal(result.response.status,401,'password recovery revokes existing sessions');
  result=await first.call('/api/auth/sign-in/email',{email,password});assert.notEqual(result.response.status,200);
  result=await first.call('/api/auth/sign-in/email',{email,password:next});assert.equal(result.data.twoFactorRedirect,true);
  result=await first.call('/api/data/student_profiles');assert.equal(result.response.status,401);
  // Cross-origin write and unsupported auth methods are rejected.
  const forged=await handleRequest(new Request(env.AUTH_ORIGIN+'/api/auth/sign-in/email',{method:'POST',headers:{origin:'https://evil.example','content-type':'application/json'},body:JSON.stringify({email,password:next})}),env,mail);assert.equal(forged.status,403);
  result=await first.call('/api/auth/sign-in/email-otp',{email,otp:'123456'});assert.equal(result.response.status,404);
});
