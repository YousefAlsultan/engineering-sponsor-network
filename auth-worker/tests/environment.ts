import {Miniflare} from 'miniflare';
import {readFile} from 'node:fs/promises';
import type {RuntimeEnv} from '../src/service.ts';
export async function environment(){
  const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2026-07-30',d1Databases:['DB'],r2Buckets:['MEDIA'],serviceBindings:{ASSETS:async()=>new Response('static fixture')}});
  const bindings=await mf.getBindings<Pick<RuntimeEnv,'DB'|'MEDIA'|'ASSETS'>>();
  for(const file of ['0000_auth.sql','0001_application.sql'])await bindings.DB.exec(await readFile(new URL('../migrations/'+file,import.meta.url),'utf8'));
  const env:RuntimeEnv={...bindings,AUTH_EMAIL:{send:async()=>({messageId:'test-only'})},AUTH_ENABLED:'true',EMAIL_ENABLED:'true',AUTH_ORIGIN:'http://localhost:8787',PROXY_ORIGINS:'',AUTH_SECRET:'local-test-only-secret-not-a-production-key-12345678'};
  return {env,close:()=>mf.dispose()};
}
