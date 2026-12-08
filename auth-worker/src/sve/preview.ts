// Isolated SVE preview: sponsor writes use only SVE_DB. Existing account
// authentication is delegated to the unchanged production account service.
import {json,HttpError} from '../http.ts';
import {adminRequest,publicRecords} from './routes.ts';
import {tick,processBatch} from './engine.ts';
import {authorizedProcessor} from './runner.ts';
import {notifyReports} from './notifications.ts';
import {alert,type Opportunity} from './store.ts';
import type {SveEnv} from './model.ts';
type Env=SveEnv&{ASSETS:Fetcher;ACCOUNTS:Fetcher};
const authPaths=new Set(['/api/session','/api/account-state','/api/admin/summary','/api/auth/sign-in/email','/api/auth/sign-out','/api/auth/two-factor/verify-totp','/api/auth/two-factor/verify-backup-code']);
async function account(request:Request,env:Env,path=new URL(request.url).pathname){const u=new URL('https://sponsierra.com'+path);const headers=new Headers(request.headers);headers.set('origin','https://sponsierra.com');headers.set('x-sponsierra-origin','https://sponsierra.com');headers.delete('host');return env.ACCOUNTS.fetch(new Request(u,{method:request.method,headers,...(!['GET','HEAD'].includes(request.method)?{body:request.body,duplex:'half'}:{})} as RequestInit));}
export default {
 async fetch(request:Request,env:Env){try{const u=new URL(request.url);if(u.pathname==='/api/_sve/job'){if(request.method!=='POST'||!await authorizedProcessor(request,env))throw new HttpError(403,'Forbidden');if(env.SVE_AUTOMATION!=='true')throw new HttpError(503,'Processing paused');const result=await processBatch(env);return json({processed:result.results?.length??0});}if(!['GET','HEAD'].includes(request.method)&&request.headers.get('origin')!==u.origin)throw new HttpError(403,'Same-origin requests required.');
  if(u.pathname==='/api/sve/public')return await publicRecords(env);
  if(u.pathname==='/api/status')return json({ready:true,registrationEnabled:false,registrationMode:'owner-test',reason:'Preview: sign in with an existing SponSierra account. New account creation is disabled here.'});
  if(u.pathname==='/api/sve/admin'){const permission=await account(new Request(u.origin+'/api/admin/summary',{headers:request.headers}),env);if(!permission.ok){if(env.SVE_DB)await alert(env.SVE_DB,'unauthorized-admin','An unauthorized Sponsor Intelligence request was blocked.','warning');throw new HttpError(permission.status,'Sign in with your existing founder account to open Sponsor Intelligence.');}const session=await account(new Request(u.origin+'/api/session',{headers:request.headers}),env);const data=await session.json() as {user?:{id:string}};if(!data.user)throw new HttpError(401,'Sign in to continue.');return await adminRequest(request,env,data.user.id);}
  if(authPaths.has(u.pathname))return account(request,env);
  if(u.pathname.startsWith('/api/'))throw new HttpError(403,'This preview only enables Sponsor Intelligence and existing-account sign-in. Your profile data remains on sponsierra.com.');
  const response=await env.ASSETS.fetch(request);const headers=new Headers(response.headers);headers.set('X-Robots-Tag','noindex, nofollow');headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");return new Response(response.body,{status:response.status,headers});
 }catch(error){return json({error:{message:error instanceof HttpError?error.message:'Sponsor Intelligence could not complete the request.'}},error instanceof HttpError?error.status:500);}},
 scheduled:(_event:ScheduledEvent,env:Env,ctx:ExecutionContext)=>ctx.waitUntil(env.SVE_AUTOMATION==='true'?(_event.cron==='* * * * *'?tick(env):notifyReports(env)):Promise.resolve())
};
