export type PhotoSet = {avatar:string;banner:string};
export const PROFILE_MEDIA_BUCKET='student-profile-media';

// Coordinate saves and cleanup across tabs sharing the browser's retry queue.
export function withProfileMediaLock<T>(owner:string,action:()=>Promise<T>):Promise<T> {
  if(typeof navigator!=='undefined' && navigator.locks)
    return navigator.locks.request(`sponsierra-profile-media:${owner}`,action);
  return action();
}

export function ownedPhotoKey(value:string,projectUrl:string,owner:string):string|null {
  try {
    const url=new URL(value),base=new URL(projectUrl);
    const prefix=`/storage/v1/object/public/${PROFILE_MEDIA_BUCKET}/`;
    if(url.origin!==base.origin || url.username || url.password || !url.pathname.startsWith(prefix))return null;
    const key=decodeURIComponent(url.pathname.slice(prefix.length));
    const [folder,file,...rest]=key.split('/');
    return folder===owner && !rest.length && /^(avatar|banner)(-[a-f0-9-]{36})?\.jpg$/.test(file) ? key : null;
  } catch {return null;}
}

export type MediaStore = {
  publicUrl:(key:string)=>string;
  upload:(key:string,dataUrl:string)=>Promise<void>;
  current:()=>Promise<PhotoSet>;
  commit:(photos:PhotoSet,before:PhotoSet)=>Promise<void>;
  remove:(keys:string[])=>Promise<void>;
};

// A failed/ambiguous database write must never cause deletion of a referenced file.
export async function cleanUnusedPhotos(keys:string[],store:MediaStore,projectUrl:string,owner:string):Promise<string[]> {
  const owned=[...new Set(keys)].filter(key=>ownedPhotoKey(store.publicUrl(key),projectUrl,owner)===key);
  if(!owned.length)return [];
  try {
    const current=await store.current();
    const active=new Set(Object.values(current).map(url=>ownedPhotoKey(url,projectUrl,owner)).filter(Boolean));
    const unused=owned.filter(key=>!active.has(key));
    if(unused.length)await store.remove(unused);
    return [];
  } catch {return owned;}
}

export async function saveProfileMedia(options:{
  before:PhotoSet;draft:PhotoSet;owner:string;projectUrl:string;store:MediaStore;
  // Persist only object keys before a request: retries survive reloads, never photos.
  remember:(keys:string[])=>void;pending:string[];
}):Promise<{photos:PhotoSet;pending:string[]}> {
  const {before,draft,owner,projectUrl,store,remember}=options;
  const photos={...draft};
  let candidates=[...options.pending];
  const oldKeys=Object.values(before).map(url=>ownedPhotoKey(url,projectUrl,owner)).filter((key):key is string=>Boolean(key));
  try {
    for(const field of ['avatar','banner'] as const) {
      if(!draft[field].startsWith('data:image/'))continue;
      // Immutable object names: failed saves cannot overwrite the old image.
      const key=`${owner}/${field}-${crypto.randomUUID()}.jpg`;
      candidates.push(key);remember(candidates);
      await store.upload(key,draft[field]);
      photos[field]=store.publicUrl(key);
    }
    candidates=[...new Set([...candidates,...oldKeys])];remember(candidates);
    await store.commit(photos,before);
  } catch(error) {
    // Re-read after a timeout: the database may have committed despite a lost reply.
    remember(await cleanUnusedPhotos(candidates,store,projectUrl,owner));
    throw error;
  }
  const pending=await cleanUnusedPhotos(candidates,store,projectUrl,owner);
  remember(pending);
  return {photos,pending};
}
