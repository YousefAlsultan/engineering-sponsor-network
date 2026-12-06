'use client';

export type AccountUser={id:string;email:string;name:string;emailVerified:boolean;twoFactorEnabled:boolean};
type Row={id:string;user_id:string;sponsor_id:string;body:string;created_at:string;display_name:string;university:string;avatar_url:string;banner_url:string;osu_email_verified:boolean;osu_trial_expires_at:string|null;tier:string;billing_status:string;paid_until:string|null;[key:string]:unknown};
type Result<T>={data:T;error:null}|{data:null;error:Error};
export const cloudflareOrigin=typeof window==='undefined'?'https://sponsierra.com':window.location.origin;
export const isCloudflareConfigured=true;
export async function accountRequest<T>(path:string,input?:unknown,method=input===undefined?'GET':'POST'):Promise<T>{
  const response=await fetch(path,{method,credentials:'same-origin',cache:'no-store',...(input===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data)throw new Error(data?.error?.message||data?.message||'Account services are unavailable. Please try again later.');
  return data as T;
}
class Query implements PromiseLike<Result<Row[]>>{
  private method='GET';private values:unknown;private filters:Record<string,unknown>={};
  constructor(private table:string){}
  select(_fields='*'){return this;}
  eq(key:string,value:unknown){this.filters[key]=value;return this;}
  order(_field:string,_options?:unknown){return this;}
  limit(_count:number){return this;}
  insert(values:unknown){this.method='POST';this.values=values;return this;}
  upsert(values:unknown,_options?:unknown){return this.insert(values);}
  update(values:unknown){this.method='PATCH';this.values=values;return this;}
  delete(){this.method='DELETE';return this;}
  private async execute():Promise<Result<Row[]>>{
    try{return {data:(await accountRequest<{data:Row[]}>('/api/data/'+this.table,this.method==='GET'?undefined:{values:this.values,filters:this.filters},this.method)).data,error:null};}
    catch(error){return {data:null,error:error instanceof Error?error:new Error('Request failed.')};}
  }
  async single():Promise<Result<Row>>{const result=await this.execute();return result.error?result:result.data[0]?{data:result.data[0],error:null}:{data:null,error:new Error('The record could not be saved or loaded.')};}
  async maybeSingle():Promise<Result<Row|null>>{const result=await this.execute();return result.error?result:{data:result.data[0]??null,error:null};}
  then<TResult1=Result<Row[]>,TResult2=never>(onfulfilled?:((value:Result<Row[]>)=>TResult1|PromiseLike<TResult1>)|null,onrejected?:((reason:unknown)=>TResult2|PromiseLike<TResult2>)|null):Promise<TResult1|TResult2>{return this.execute().then(onfulfilled,onrejected);}
}
async function getUser(){try{const data=await accountRequest<{user:AccountUser|null}>('/api/session');return {data:{user:data.user},error:null};}catch(error){return {data:{user:null},error:error instanceof Error?error:new Error('Sign in is unavailable.')};}}
const client={
  auth:{getUser,
    onAuthStateChange(callback:(event:string,session:{user:AccountUser}|null)=>void){let active=true;const change=()=>{void getUser().then(({data})=>{if(active)callback(data.user?'SIGNED_IN':'SIGNED_OUT',data.user?{user:data.user}:null);});};window.addEventListener('sponsierra-auth-changed',change);window.addEventListener('focus',change);return {data:{subscription:{unsubscribe(){active=false;window.removeEventListener('sponsierra-auth-changed',change);window.removeEventListener('focus',change);}}}};},
    async signOut(){try{await accountRequest('/api/auth/sign-out',{});window.dispatchEvent(new Event('sponsierra-auth-changed'));return {error:null};}catch(error){return {error};}}
  },
  from:(table:string)=>new Query(table),
  async rpc(name:string,values:unknown):Promise<Result<unknown>>{try{return {data:await accountRequest('/api/rpc/'+name,values),error:null};}catch(error){return {data:null,error:error instanceof Error?error:new Error('Request failed.')};}},
  storage:{from:(_bucket:string)=>({
    getPublicUrl:(key:string)=>({data:{publicUrl:'/api/media/'+key}}),
    async upload(key:string,blob:Blob,_options?:unknown){try{const response=await fetch('/api/media/'+key,{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'image/jpeg'},body:blob});if(!response.ok){const data=await response.json().catch(()=>null);throw new Error(data?.error?.message||'Photo upload failed.');}return {error:null};}catch(error){return {error};}},
    async remove(keys:string[]){try{await accountRequest('/api/media',{keys},'DELETE');return {error:null};}catch(error){return {error};}}
  })}
};
export type CloudflareClient=typeof client;
export function getCloudflareClient(){return client;}
