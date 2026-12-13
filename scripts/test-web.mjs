/* global fetch */
import {Buffer} from 'node:buffer';
import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,readdir,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {createServer} from 'node:net';
import process from 'node:process';
import assert from 'node:assert/strict';

const dir=process.env.QA_OUT??await mkdtemp(join(tmpdir(),'tsukuyomi-web-'));
await mkdir(dir,{recursive:true});
const init=createServer();
await new Promise((resolve,reject)=>{init.once('error',reject);init.listen(0,'127.0.0.1',resolve);});
const port=init.address().port;
await new Promise((resolve,reject)=>init.close(err=>err?reject(err):resolve()));
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'inherit'});
const url='http://127.0.0.1:'+port+'/';
async function command(script,...args){
 await new Promise((resolve,reject)=>{
   const p=spawn(process.execPath,[script,url,dir,...args],{stdio:'inherit'});
   p.once('error',reject);p.once('exit',c=>c===0?resolve():reject(new Error(script+' exit '+String(c))));
 });
}
try{
 let homepage;
 for(let i=0;i<80;i++){
   try{const r=await fetch(url);if(r.ok){homepage=await r.text();break;}}catch{/* wait for Vite */}
   await delay(150);
 }
 assert.ok(homepage?.includes('PROJECT TSUKUYOMI'),'built homepage unavailable');
 assert.ok(!homepage.includes('data:model/glb'));
 const assets=await readdir('dist/assets');
 const glbs=assets.filter(name=>name.endsWith('.glb'));
 assert.equal(glbs.length,4,'must emit all authored GLBs as separate hashed files');
 for(const file of glbs){
   const response=await fetch(url+'assets/'+file);
   assert.equal(response.status,200,file);
   const bytes=Buffer.from(await response.arrayBuffer());
   assert.equal(bytes.toString('ascii',0,4),'glTF',file);
   assert.equal(bytes.length,(await stat('dist/assets/'+file)).size);
 }
 await command('scripts/exhibition-check.mjs',...(process.argv.includes('--fast')?['interactions']:[]));
 await command('scripts/joystick-check.mjs');
 process.stdout.write('HTTP production checks passed. Captures: '+dir+'\n');
}finally{server.kill();}
