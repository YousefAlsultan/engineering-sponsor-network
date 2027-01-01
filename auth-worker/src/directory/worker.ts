// Deployment identity is retained. Research is archived and never dispatched here.
import {json,HttpError} from '../http.ts';
import {directoryApi} from './api.ts';
import {publicRecords} from './public.ts';
import {processMonitor,monitorTick,deliverMonitorMail} from './monitor.ts';
import {uploadLogo,readLogo,cleanupLogos} from '../sve/logos.ts';
import {authorizedProcessor} from '../sve/runner.ts';
import {syncBudget} from '../sve/budget.ts';
import type {SveEnv} from '../sve/model.ts';
type Env=SveEnv&{ASSETS:Fetcher;ACCOUNTS:Fetcher};
const authPaths=new Set(['/api/session','/api/account-state','/api/admin/summary','/api/auth/sign-in/email','/api/auth/sign-out','/api/auth/two-factor/verify-totp','/api/auth/two-factor/verify-backup-code']);
async function account(request:Request,env:Env,path=new URL(request.url).pathname){const headers=new Headers(request.headers);headers.set('origin','https://sponsierra.com');headers.set('x-sponsierra-origin','https://sponsierra.com');headers.delete('host');return env.ACCOUNTS.fetch(new Request('https://sponsierra.com'+path,{method:request.method,headers,...(!['GET','HEAD'].includes(request.method)?{body:request.body,duplex:'half'}:{})} as RequestInit));}
export default {
 async fetch(request:Request,env:Env){try{const u=new URL(request.url);if(u.pathname==='/api/_sve/job'){if(request.method!=='POST'||!await authorizedProcessor(request,env))throw new HttpError(403,'Forbidden');const action=u.searchParams.get('action');if(action==='notification-test'){const db=env.SVE_DB!,id='deployment-notification-test';await db.prepare("INSERT OR IGNORE INTO directory_mail(id,kind,entity_id,payload,due_at) VALUES(?,'summary',?,'{\"startedAt\":\"Sponsor Monitor deployment delivery check\",\"jobs\":[]}',?)").bind(id,id,new Date().toISOString()).run();await deliverMonitorMail(env);return json(await db.prepare('SELECT status,sent_at,error FROM directory_mail WHERE id=?').bind(id).first());}if(action==='usage'){await syncBudget(env,fetch,Date.now(),true);return json({budget:await env.SVE_DB!.prepare('SELECT * FROM sve_provider_budget ORDER BY month DESC LIMIT 1').first()});}if(action)throw new HttpError(410,'Research operations have been retired.');return json(await processMonitor(env));}if(!['GET','HEAD'].includes(request.method)&&request.headers.get('origin')!==u.origin)throw new HttpError(403,'Same-origin requests required.');
 if(u.pathname.startsWith('/api/sve/logo/')&&request.method==='GET')return readLogo(request,env);if(u.pathname==='/api/sve/public'&&request.method==='GET')return publicRecords(env);
 if(u.pathname==='/api/status')return json({ready:true,registrationEnabled:false,registrationMode:'owner-test',reason:'Use your existing SponSierra account. New accounts are managed on sponsierra.com.'});
 if(u.pathname==='/api/sve/admin'||u.pathname==='/api/sve/logo-upload'){const permission=await account(new Request(u.origin+'/api/admin/summary',{headers:request.headers}),env);if(!permission.ok)throw new HttpError(permission.status,'Sign in with your administrator account to open Sponsor Manager.');const session=await (await account(new Request(u.origin+'/api/session',{headers:request.headers}),env)).json() as {user?:{id:string}};if(!session.user)throw new HttpError(401,'Sign in to continue.');if(u.pathname==='/api/sve/logo-upload'){if(request.method!=='POST')throw new HttpError(405,'Use POST.');return uploadLogo(request,env,session.user.id);}return directoryApi(request,env,session.user.id);}
 if(authPaths.has(u.pathname))return account(request,env);if(u.pathname.startsWith('/api/'))throw new HttpError(404,'Endpoint unavailable.');return env.ASSETS.fetch(request);
 }catch(error){return json({error:{message:error instanceof HttpError?error.message:error instanceof Error&&error.name==='ZodError'?'Invalid fields.':'Sponsor Manager could not complete this request.'}},error instanceof HttpError?error.status:error instanceof Error&&error.name==='ZodError'?400:500);}},
 scheduled:(_event:ScheduledEvent,env:Env,ctx:ExecutionContext)=>ctx.waitUntil(Promise.all([monitorTick(env),cleanupLogos(env)]))
};
