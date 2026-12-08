import {iso,type SveEnv} from './model.ts';
import {configuration,alert} from './store.ts';
import {boundedText,SourceError,type Fetcher} from './sources.ts';
export async function syncBudget(env:SveEnv,fetcher:Fetcher=fetch,now=Date.now(),force=false){
 if(!env.SVE_DB||!env.TAVILY_API_KEY)return;
 const db=env.SVE_DB,month=iso(now).slice(0,7),previous=await db.prepare('SELECT checked_at FROM sve_provider_budget WHERE month=?').bind(month).first<{checked_at:string}>();
 if(!force&&previous&&now-Date.parse(previous.checked_at)<3600000)return;
 const response=await fetcher('https://api.tavily.com/usage',{headers:{Authorization:'Bearer '+env.TAVILY_API_KEY},signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw new SourceError('usage_unavailable','Unable to reconcile the provider free allowance',true);
 const data=JSON.parse(await boundedText(response,16000)),a=data.account;
 if(!a||!Number.isFinite(a.plan_usage)||a.plan_usage<0||!Number.isInteger(a.plan_limit)||a.plan_limit!==1000||a.paygo_usage!==0||a.current_plan!=='Researcher'){
  const {config}=await configuration(db);config.searchEnabled=false;await db.prepare('UPDATE sve_config SET value=?,revision=revision+1 WHERE id=1').bind(JSON.stringify(config)).run();await alert(db,'billing_configuration','Search paused: provider account does not match the approved free plan.');throw new SourceError('billing_configuration','Provider free-plan safety check failed',false);
 }
 const local=await db.prepare('SELECT total FROM sve_usage WHERE month=?').bind(month).first<{total:number}>();
 await db.prepare('INSERT INTO sve_provider_budget(month,provider_used,internal_at_sync,free_limit,checked_at) VALUES(?,?,?,?,?) ON CONFLICT(month) DO UPDATE SET provider_used=excluded.provider_used,internal_at_sync=excluded.internal_at_sync,free_limit=excluded.free_limit,checked_at=excluded.checked_at').bind(month,a.plan_usage,local?.total??0,1000,iso(now)).run();
}
