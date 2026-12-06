import {spawnSync} from 'node:child_process';
import {mkdir,copyFile} from 'node:fs/promises';
const result=spawnSync(process.execPath,['node_modules/next/dist/bin/next','build'],{stdio:'inherit'});
if(result.status!==0)process.exit(result.status||1);
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await copyFile('worker/site-proxy.js','dist/server/index.js');
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Built Next static assets for Cloudflare and the Sites proxy Worker.');
