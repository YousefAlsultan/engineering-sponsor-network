export class HttpError extends Error { status:number;constructor(status:number,message:string){super(message);this.status=status;} }
export function json(value:unknown,status=200){return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});}
export async function bytes(request:Pick<Request,'headers'|'body'>,max:number):Promise<Uint8Array>{
  if(Number(request.headers.get('content-length'))>max)throw new HttpError(413,'Request is too large.');
  const reader=request.body?.getReader();if(!reader)return new Uint8Array();
  const parts:Uint8Array[]= [];let length=0;
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>max){await reader.cancel();throw new HttpError(413,'Request is too large.');}parts.push(value);}
  const out=new Uint8Array(length);let offset=0;for(const part of parts){out.set(part,offset);offset+=part.length;}return out;
}
export async function body(request:Pick<Request,'headers'|'body'>,max=16384):Promise<Record<string,unknown>>{
  if(!request.headers.get('content-type')?.includes('application/json'))throw new HttpError(415,'Use JSON for this request.');
  try{const value=JSON.parse(new TextDecoder().decode(await bytes(request,max)));if(!value||typeof value!=='object'||Array.isArray(value))throw new Error();return value;}
  catch(error){if(error instanceof HttpError)throw error;throw new HttpError(400,'Invalid JSON request.');}
}
export function text(value:unknown,max:number,min=0):string{if(typeof value!=='string'||value.length>max||value.trim().length<min)throw new HttpError(400,'Check the required fields and their length.');return value;}
export async function keyedDigest(secret:string,value:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);const digest=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value));return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}
