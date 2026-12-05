import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanUnusedPhotos, ownedPhotoKey, saveProfileMedia, type MediaStore, type PhotoSet } from '../src/lib/profile-media.ts';

const projectUrl='https://example.supabase.co',owner='test-owner';
const url=(key:string)=>`${projectUrl}/storage/v1/object/public/student-profile-media/${key}`;
const initial={avatar:url(`${owner}/avatar.jpg`),banner:url(`${owner}/banner.jpg`)};
function fixture() {
  let current={...initial};
  const events:string[]=[],uploaded:string[]=[],deleted:string[]=[];
  let remembered:string[]=[];
  const store:MediaStore={publicUrl:url,
    upload:async key=>{uploaded.push(key);events.push('upload');},
    current:async()=>({...current}),
    commit:async photos=>{events.push('commit');current={...photos};},
    remove:async keys=>{events.push('remove');deleted.push(...keys);}
  };
  const save=(draft:PhotoSet)=>saveProfileMedia({before:initial,draft,owner,projectUrl,store,pending:[],remember:keys=>{remembered=[...keys];}});
  return {store,events,uploaded,deleted,save,remembered:()=>remembered,current:()=>current};
}

test('removed draft images are never uploaded; saved deletions follow profile commit',async()=>{
  const f=fixture();
  const result=await f.save({avatar:'',banner:''});
  assert.equal(f.uploaded.length,0);
  assert.deepEqual(f.events,['commit','remove']);
  assert.deepEqual(f.deleted,[`${owner}/avatar.jpg`,`${owner}/banner.jpg`]);
  assert.deepEqual(result.photos,{avatar:'',banner:''});
  assert.deepEqual(f.remembered(),[]);
});

test('replacement uses a fresh object and cleans the old file without deleting unchanged banner',async()=>{
  const f=fixture();
  const result=await f.save({avatar:'data:image/jpeg;base64,test',banner:initial.banner});
  assert.equal(f.uploaded.length,1);
  assert.match(f.uploaded[0],/^test-owner\/avatar-[a-f0-9-]{36}\.jpg$/);
  assert.deepEqual(f.deleted,[`${owner}/avatar.jpg`]);
  assert.equal(result.photos.avatar,url(f.uploaded[0]));
  assert.deepEqual(f.events,['upload','commit','remove']);
});

test('failed profile save removes staged uploads and preserves original files',async()=>{
  const f=fixture();
  f.store.commit=async()=>{throw new Error('database unavailable');};
  await assert.rejects(f.save({avatar:'data:image/jpeg;base64,test',banner:initial.banner}),/database unavailable/);
  assert.deepEqual(f.deleted,f.uploaded);
  assert.deepEqual(f.current(),initial);
});

test('partially failed upload cleans every staged key without attempting a profile update',async()=>{
  const f=fixture();
  const original=f.store.upload;
  f.store.upload=async(key,value)=>{await original(key,value);if(key.includes('/banner-'))throw new Error('upload failed');};
  await assert.rejects(f.save({avatar:'data:image/jpeg;base64,test',banner:'data:image/jpeg;base64,test'}),/upload failed/);
  assert.equal(f.events.includes('commit'),false);
  assert.deepEqual(f.deleted,f.uploaded);
});

test('ambiguous save response never deletes a newly referenced image',async()=>{
  const f=fixture(),commit=f.store.commit;
  f.store.commit=async(photos,before)=>{await commit(photos,before);throw new Error('reply lost');};
  await assert.rejects(f.save({avatar:'data:image/jpeg;base64,test',banner:initial.banner}),/reply lost/);
  assert.equal(f.deleted.includes(f.uploaded[0]),false);
  assert.equal(f.current().avatar,url(f.uploaded[0]));
});

test('failed storage deletion retains retry keys and a retry clears them',async()=>{
  const f=fixture(),remove=f.store.remove;
  f.store.remove=async()=>{throw new Error('storage unavailable');};
  const result=await f.save({avatar:'',banner:initial.banner});
  assert.ok(result.pending.includes(`${owner}/avatar.jpg`));
  assert.ok(f.remembered().length);
  f.store.remove=remove;
  assert.deepEqual(await cleanUnusedPhotos(result.pending,f.store,projectUrl,owner),[]);
  assert.deepEqual(f.deleted,[`${owner}/avatar.jpg`]);
});

test('ownership, bucket, origin, traversal and active references are enforced before cleanup',async()=>{
  const f=fixture();
  for(const value of [url('other-owner/avatar.jpg'),url(`${owner}/../other-owner/avatar.jpg`),url(`${owner}/avatar%2Fother.jpg`),'https://evil.example/avatar.jpg','data:image/jpeg;base64,test'])
    assert.equal(ownedPhotoKey(value,projectUrl,owner),null);
  assert.equal(ownedPhotoKey(initial.avatar+'?v=123',projectUrl,owner),`${owner}/avatar.jpg`);
  await cleanUnusedPhotos([`${owner}/avatar.jpg`,'other-owner/avatar.jpg','../other-owner/avatar.jpg'],f.store,projectUrl,owner);
  assert.deepEqual(f.deleted,[]);
  f.store.current=async()=>{throw new Error('cannot determine references');};
  assert.deepEqual(await cleanUnusedPhotos([`${owner}/avatar.jpg`],f.store,projectUrl,owner),[`${owner}/avatar.jpg`]);
  assert.deepEqual(f.deleted,[]);
});
