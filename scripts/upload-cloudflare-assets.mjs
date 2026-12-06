import {readFile} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {createInterface} from 'node:readline';
process.stdout.write('Ready for asset upload session JSON on stdin (input is hidden).\n');
if(process.stdin.isTTY)process.stdin.setRawMode(true);
const rl=createInterface({input:process.stdin,terminal:false});
const input=await new Promise(resolve=>rl.once('line',line=>{rl.close();resolve(JSON.parse(line));}));
if(process.stdin.isTTY)process.stdin.setRawMode(false);
const manifest=JSON.parse(await readFile('.local/assets-manifest.json','utf8'));
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain','.json':'application/json','.ico':'image/x-icon'};
let completion=input.session.jwt;
for(const bucket of input.session.buckets){const form=new FormData();for(const hash of bucket){const [path]=Object.entries(manifest).find(([,value])=>value.hash===hash);const bytes=await readFile(join('out',path));form.append(hash,new Blob([bytes.toString('base64')],{type:types[extname(path)]||'application/octet-stream'}),hash);}
 const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${input.accountId}/workers/assets/upload?base64=true`,{method:'POST',headers:{Authorization:'Bearer '+input.session.jwt},body:form});
 const result=await response.json();if(!response.ok||!result.success)throw new Error(`Asset upload failed (${response.status}); ${JSON.stringify(result.errors)}`);if(result.result?.jwt)completion=result.result.jwt;
}
// The caller captures this privately; never print this output to the chat.
process.stdout.write(JSON.stringify({completionToken:completion})+'\n');
