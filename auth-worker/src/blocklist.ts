import hashes from '../data/common-password-digests.json' with {type:'json'};
const blocked=new Set(hashes);
export async function isCommonPassphrase(value:string):Promise<boolean>{
  const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value.toLowerCase()));
  return blocked.has(Array.from(new Uint8Array(raw),b=>b.toString(16).padStart(2,'0')).join(''));
}
