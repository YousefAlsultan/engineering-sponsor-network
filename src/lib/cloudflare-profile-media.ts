import type { CloudflareClient } from './cloudflare-browser';
import { PROFILE_MEDIA_BUCKET, type MediaStore, type PhotoSet } from './profile-media.ts';

export function profileMediaStore(client:CloudflareClient,owner:string,commit:MediaStore['commit']):MediaStore {
  const bucket=client.storage.from(PROFILE_MEDIA_BUCKET);
  return {
    publicUrl:key=>bucket.getPublicUrl(key).data.publicUrl,
    upload:async(key,value)=>{
      const blob=await (await fetch(value)).blob();
      const {error}=await bucket.upload(key,blob,{contentType:'image/jpeg',upsert:false,cacheControl:'60'});
      if(error)throw error;
    },
    current:async()=>{
      const {data,error}=await client.from('student_profiles').select('avatar_url,banner_url').eq('user_id',owner).single();
      if(error)throw error;
      return {avatar:data.avatar_url,banner:data.banner_url} as PhotoSet;
    },
    commit,
    remove:async keys=>{const {error}=await bucket.remove(keys);if(error)throw error;}
  };
}
