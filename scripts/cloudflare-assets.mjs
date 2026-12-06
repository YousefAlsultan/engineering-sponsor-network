import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join,relative,extname,resolve} from 'node:path';
import {createBLAKE3} from 'hash-wasm';
const root=resolve('out'),hasher=await createBLAKE3(),manifest={};
async function visit(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=join(dir,entry.name);if(entry.isDirectory())await visit(file);else{const data=await readFile(file);const hash=hasher.init().update(data.toString('base64')).update(extname(file).slice(1)).digest('hex').slice(0,32);manifest['/'+relative(root,file).replaceAll('\\','/')]={hash,size:data.length};}}}
await visit(root);await writeFile('.local/assets-manifest.json',JSON.stringify(manifest));console.log(JSON.stringify(manifest));
