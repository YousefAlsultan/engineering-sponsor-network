import {iso,type SveEnv} from './model.ts';
import {alert} from './store.ts';
export async function authorizedProcessor(request:Request,env:SveEnv){
 const secret=env.SVE_PROCESSOR_TOKEN,given=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
 if(!secret||given.length!==64)return false;
 const encoder=new TextEncoder(),key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=await crypto.subtle.sign('HMAC',key,encoder.encode('sve-bounded-processor'));
 const candidate=await crypto.subtle.importKey('raw',encoder.encode(given),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 return crypto.subtle.verify('HMAC',candidate,signature,encoder.encode('sve-bounded-processor'));
}
export async function dispatchResearch(env:SveEnv,local:()=>Promise<unknown>){
 if(!env.SVE_DB||!env.SVE_PROCESSOR||!env.SVE_PROCESSOR_TOKEN)return local();
 const ready=await env.SVE_DB.prepare("SELECT j.id FROM sve_jobs j JOIN sve_runs r ON r.id=j.run_id WHERE r.status='running' AND j.status='queued' AND j.available_at<=? LIMIT 3").bind(iso()).all();
 if(!ready.results.length)return local();
 const results=await Promise.allSettled(ready.results.map(async()=>{const response=await env.SVE_PROCESSOR!.fetch(new Request('https://sve.internal/api/_sve/job',{method:'POST',headers:{authorization:'Bearer '+env.SVE_PROCESSOR_TOKEN}}));const body=await response.json();if(!response.ok)throw Error('Processor failed');return body;}));
 if(results.some(r=>r.status==='rejected'))await alert(env.SVE_DB,'processor_dispatch','A bounded processing request failed. Leases and retries will recover it.','warning');
 return {workers:results.length,completed:results.filter(r=>r.status==='fulfilled').length};
}
