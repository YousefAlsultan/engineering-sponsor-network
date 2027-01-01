import {createAuth,type MailDelivery} from './auth.ts';
import {sendAccountCode} from './email.ts';
import {body,HttpError,json,keyedDigest} from './http.ts';
import {handleData,handleMedia,handleRpc,type Account} from './data.ts';
import {validatePassphrase} from './policy.ts';
import {directoryApi as adminRequest} from './directory/api.ts';
import {publicRecords} from './directory/public.ts';
import type {SveEnv} from './sve/model.ts';

export type RuntimeEnv=Pick<Cloudflare.Env,'DB'|'MEDIA'|'AUTH_EMAIL'|'ASSETS'>&SveEnv&{
  SVE_ENGINE?:{fetch(request:Request):Promise<Response>};
  AUTH_ENABLED:string;EMAIL_ENABLED:string;AUTH_ORIGIN:string;PROXY_ORIGINS:string;
  AUTH_SECRET?:string;ADMIN_EMAIL?:string;REGISTRATION_MODE?:string;REGISTRATION_EMAILS?:string;
};
const authRoutes=new Set(['/sign-up/email','/sign-in/email','/sign-out','/email-otp/send-verification-otp','/email-otp/verify-email','/email-otp/request-password-reset','/email-otp/reset-password','/two-factor/enable','/two-factor/verify-totp','/two-factor/verify-backup-code']);
export async function handleRequest(request:Request,env:RuntimeEnv,mailOverride?:MailDelivery):Promise<Response>{
  const url=new URL(request.url),path=url.pathname;
  try {
    if(!path.startsWith('/api/'))return await env.ASSETS.fetch(request);
    if((path==='/api/sve/public'||path.startsWith('/api/sve/logo/'))&&request.method==='GET')return env.SVE_ENGINE?await env.SVE_ENGINE.fetch(request):await publicRecords(env);
    const ready=env.AUTH_ENABLED==='true'&&env.EMAIL_ENABLED==='true'&&Boolean(env.AUTH_SECRET&&env.AUTH_SECRET.length>=32);
    if(path==='/api/status')return json({provider:'cloudflare',registrationEnabled:ready,registrationMode:env.REGISTRATION_MODE==='owner-test'?'owner-test':'public',ready,reason:ready?null:'Account registration is not available yet. Email delivery and production security checks are still being completed.'});
    if(!ready){if(path==='/api/session')return json({user:null,state:'unavailable'});throw new HttpError(503,'Account services are not available yet. Please try again after setup is complete.');}
    const allowed=new Set([env.AUTH_ORIGIN,...env.PROXY_ORIGINS.split(',').filter(Boolean)]);
    const proxyOrigin=request.headers.get('x-sponsierra-origin');
    const origin=proxyOrigin&&allowed.has(proxyOrigin)?proxyOrigin:url.origin;
    if(!allowed.has(origin))throw new HttpError(403,'Unrecognized application origin.');
    if(!['GET','HEAD'].includes(request.method)&&request.headers.get('origin')!==origin)throw new HttpError(403,'This request must come from the application.');
    if(request.method==='OPTIONS')throw new HttpError(403,'Cross-origin API access is not supported.');
    // Free email delivery is limited to pre-verified recipients. Keep the first
    // live account trial restricted to privately configured verified recipients.
    if(env.REGISTRATION_MODE==='owner-test'&&path==='/api/auth/sign-up/email'){
      const input=await body(request.clone());
      const recipients=new Set([env.ADMIN_EMAIL??'',...(env.REGISTRATION_EMAILS??'').split(',')].map(value=>value.trim().toLowerCase()).filter(Boolean));
      if(typeof input.email!=='string'||!recipients.has(input.email.trim().toLowerCase()))throw new HttpError(403,'New-account email verification is not available for this address yet. Existing accounts can sign in normally.');
    }
    const secret=env.AUTH_SECRET!;
    const auth=createAuth(env.DB,origin,secret,mailOverride??(async data=>sendAccountCode(env.AUTH_EMAIL,{enabled:env.EMAIL_ENABLED==='true',recipient:data.email,code:data.otp,purpose:data.type==='forget-password'?'recover-account':'verify-email'})));
    await auth.$context;
    const session=()=>auth.api.getSession({headers:request.headers});
    const assured=async()=>{
      const s=await session();if(!s?.user.emailVerified)return null;
      // Two-factor enrollment is optional. Once enabled, every session must
      // still complete the second factor; older passcode-only sessions cannot bypass it.
      if(!s.user.twoFactorEnabled)return s;
      const record=await env.DB.prepare('SELECT verified_at FROM session_assurance WHERE session_id=? AND user_id=?').bind(s.session.id,s.user.id).first<{verified_at:number}>();
      return record&&record.verified_at>Date.now()-12*60*60*1000?s:null;
    };
    if(path==='/api/session'||path==='/api/account-state'){
      if(request.method!=='GET')throw new HttpError(405,'Method not allowed.');
      const s=await session(),full=await assured();
      const state=full?'ready':s?.user?s.user.emailVerified?'factor-required':'verify-email':'signed-out';
      return json({state,user:full||path==='/api/account-state'?s?.user??null:null});
    }
    // Persistent, atomic counters, with HMAC keys so email/IP values aren't stored.
    async function limit(scope:string,max:number,window:number){
      const key=await keyedDigest(secret,scope),now=Date.now();
      const row=await env.DB.prepare('INSERT INTO request_limits(key,attempts,window_start) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start<=? THEN 1 ELSE attempts+1 END,window_start=CASE WHEN window_start<=? THEN excluded.window_start ELSE window_start END RETURNING attempts').bind(key,now,now-window,now-window).first<{attempts:number}>();
      if(!row||row.attempts>max)throw new HttpError(429,'Too many attempts. Please wait before trying again.');
    }
    if(path.startsWith('/api/auth/')){
      const route=path.slice('/api/auth'.length);
      if(request.method!=='POST'||!authRoutes.has(route))throw new HttpError(404,'Authentication method not available.');
      const input=await body(request.clone());
      await limit('auth-ip:'+request.headers.get('cf-connecting-ip'),20,60000);
      if(typeof input.email==='string')await limit('auth-email:'+route+':'+input.email.toLowerCase(),5,60000);
      if(['/sign-up/email','/email-otp/reset-password'].includes(route)){
        if(typeof input.passwordConfirmation!=='string')throw new HttpError(400,'Confirm your password.');
        const error=validatePassphrase(input.password,input.passwordConfirmation);if(error)throw new HttpError(400,error);
      }
      if(input.trustDevice)throw new HttpError(400,'An authenticator code is required at every sign-in.');
      if(route==='/email-otp/send-verification-otp'&&input.type!=='email-verification')throw new HttpError(400,'This endpoint only verifies email ownership.');
      if(route==='/two-factor/enable'){
        const s=await session();if(!s?.user.emailVerified)throw new HttpError(401,'Verify your email first.');
        if(s.user.twoFactorEnabled)throw new HttpError(409,'An authenticator is already enabled. Sign in with its code to continue.');
        if(input.method&&input.method!=='totp')throw new HttpError(400,'Use an authenticator app.');
      }
      const response=await auth.handler(new Request(origin+path,{method:'POST',headers:request.headers,body:JSON.stringify(input)}));
      const data=await response.clone().json().catch(()=>null) as Record<string,unknown>|null;
      if(response.ok&&['/two-factor/verify-totp','/two-factor/verify-backup-code'].includes(route)){
        const token=typeof data?.token==='string'?data.token:null;
        if(!token)throw new HttpError(500,'Could not establish the verified session.');
        // Enrollment rotates the cookie session; the library's JSON token can
        // still describe the pre-enrollment session. Verify the issued cookie.
        const cookieMap=new Map((request.headers.get('cookie')??'').split(';').filter(Boolean).map(part=>{const i=part.indexOf('=');return [part.slice(0,i).trim(),part.slice(i+1)] as const;}));
        for(const value of response.headers.getSetCookie()){const pair=value.split(';')[0],i=pair.indexOf('=');cookieMap.set(pair.slice(0,i),pair.slice(i+1));}
        const headers=new Headers(request.headers);headers.set('cookie',[...cookieMap].map(([k,v])=>k+'='+v).join('; '));
        const context=await auth.$context,record=await auth.api.getSession({headers});
        if(!record?.user.emailVerified||!record.user.twoFactorEnabled){await context.internalAdapter.deleteSession(token);throw new HttpError(401,'Complete authenticator enrollment first.');}
        const digest=await keyedDigest(secret,`${record.user.id}:${route}:${input.code}`),now=Date.now();
        const expires=route.endsWith('verify-totp')?now+120000:now+365*24*60*60*1000;
        const used=await env.DB.prepare('INSERT INTO consumed_factors(user_id,digest,expires_at) VALUES(?,?,?) ON CONFLICT(user_id,digest) DO UPDATE SET expires_at=excluded.expires_at WHERE consumed_factors.expires_at<? RETURNING digest').bind(record.user.id,digest,expires,now).first();
        if(!used){await context.internalAdapter.deleteSession(token);throw new HttpError(401,'That code was already used. Enter a new code.');}
        await env.DB.prepare('INSERT INTO session_assurance(session_id,user_id,verified_at) VALUES(?,?,?) ON CONFLICT(session_id) DO UPDATE SET verified_at=excluded.verified_at').bind(record.session.id,record.user.id,now).run();
      }
      // API responses never expose a session token to JavaScript. Cookies are HttpOnly.
      if(data){delete data.token;const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.set('Referrer-Policy','no-referrer');return new Response(JSON.stringify(data),{status:response.status,headers});}
      return response;
    }
    const verified=await assured();if(!verified)throw new HttpError(401,'Sign in with your passcode and complete any enabled authenticator check to continue.');
    const user=verified.user as Account;
    await limit('api-user:'+user.id,100,60000);
    if(path==='/api/sve/admin'||path==='/api/sve/logo-upload'){
      if(!env.ADMIN_EMAIL||user.email.toLowerCase()!==env.ADMIN_EMAIL.toLowerCase())throw new HttpError(403,'Administrator access required.');
      return env.SVE_ENGINE?await env.SVE_ENGINE.fetch(request):await adminRequest(request,env,user.id);
    }
    if(path.startsWith('/api/data/'))return await handleData(request,env,user);
    if(path.startsWith('/api/rpc/'))return await handleRpc(request,env,user);
    if(path==='/api/media'||path.startsWith('/api/media/'))return await handleMedia(request,env,user);
    if(path==='/api/admin/summary'){
      if(!env.ADMIN_EMAIL||user.email.toLowerCase()!==env.ADMIN_EMAIL.toLowerCase())throw new HttpError(403,'Administrator access required.');
      const users=await env.DB.prepare('SELECT count(*) AS count FROM auth_users').first();
      return json({users});
    }
    throw new HttpError(404,'Resource not found.');
  } catch(error){return error instanceof HttpError?json({error:{message:error.message}},error.status):json({error:{message:'The request could not be completed. Please try again later.'}},500);}
}

export async function sweepUnusedMedia(env:RuntimeEnv){
  const rows=await env.DB.prepare('SELECT object_key,user_id FROM media_objects WHERE created_at<? LIMIT 100').bind(Date.now()-60*60*1000).all<{object_key:string;user_id:string}>();
  for(const row of rows.results){
    const record=await env.DB.prepare('SELECT payload FROM profiles WHERE user_id=?').bind(row.user_id).first<{payload:string}>();
    const p=record?JSON.parse(record.payload):{},value='/api/media/'+row.object_key;
    if(p.avatar_url===value||p.banner_url===value)continue;
    await env.MEDIA.delete(row.object_key);await env.DB.prepare('DELETE FROM media_objects WHERE object_key=?').bind(row.object_key).run();
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM request_limits WHERE window_start<?').bind(Date.now()-24*60*60*1000),
    env.DB.prepare('DELETE FROM consumed_factors WHERE expires_at<?').bind(Date.now())
  ]);
}
