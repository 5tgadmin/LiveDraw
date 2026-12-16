import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';

const browserPath=process.argv[2];
assert.ok(browserPath,'Pass an installed Chromium browser path');
const base=process.env.LIVEDRAW_TEST_URL||'http://127.0.0.1:9000';
const port=19188;
const dbg='http://127.0.0.1:'+port;
const pause=(ms)=>new Promise(r=>setTimeout(r,ms));
async function until(fn,max=18000){const t=Date.now();while(Date.now()-t<max){try{const v=await fn();if(v)return v;}catch{}await pause(125)}throw new Error('Timed out')}
const child=spawn(browserPath,['--headless=new','--no-first-run','--disable-background-networking','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--remote-debugging-port='+port,'--window-size=1440,1000','--user-data-dir='+resolve('.browser-test'),'about:blank'],{windowsHide:true,stdio:'ignore'});
try{
 const targets=await until(async()=>{const r=await fetch(dbg+'/json/list');const j=await r.json();return j.find(p=>p.type==='page')});
 const ws=new WebSocket(targets.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
 let n=0;const pending=new Map(),issues=[];
 ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&pending.has(d.id)){const [r,j]=pending.get(d.id);pending.delete(d.id);d.error?j(new Error(d.error.message)):r(d.result)}if(d.method==='Runtime.exceptionThrown')issues.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text)};
 async function c(method,params={}){return new Promise((r,j)=>{const id=++n;pending.set(id,[r,j]);ws.send(JSON.stringify({id,method,params}));});}
 async function run(expression){let r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 await c('Page.enable');await c('Runtime.enable');await c('Page.navigate',{url:base});
 await until(()=>run("document.querySelector('#stage')?.dataset.ready === 'true'"));
 assert.equal(await run("document.querySelector('#live').hidden"),true);
 await run("document.querySelector('#demo').click()");
 await until(()=>run("document.querySelector('#stage').classList.contains('is-mouse')"));
 const bounds=await run("document.querySelector('#ink').getBoundingClientRect().toJSON()");
 const x=Math.round(bounds.left+bounds.width*.34),y=Math.round(bounds.top+bounds.height*.5);
 async function drag(points,button='left'){
  const flags=button==='right'?2:1;
  await c('Input.dispatchMouseEvent',{type:'mousePressed',x:points[0][0],y:points[0][1],button,buttons:flags,clickCount:1});
  for(const [x,y] of points.slice(1))await c('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button,buttons:flags});
  const [x,y]=points.at(-1);await c('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button,buttons:0,clickCount:1});
 }
 const alpha="document.querySelector('#ink').getContext('2d').getImageData(510,360,2,2).data[3]";
 await run(`(()=>{const c=document.querySelector('#ink').getContext('2d');window.strokeOps=[];
  for(const key of ['clearRect','lineTo','quadraticCurveTo']){
   const original=c[key];c[key]=function(...args){if(key==='clearRect')window.strokeOps=[];else window.strokeOps.push(key);return original.apply(this,args);};
  }})()`);
 async function liveStroke(points){
  await c('Input.dispatchMouseEvent',{type:'mousePressed',x:points[0][0],y:points[0][1],button:'left',buttons:1,clickCount:1});
  for(const [x,y] of points.slice(1))await c('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'left',buttons:1});
  const ops=await run('window.strokeOps');
  const [x,y]=points.at(-1);
  await c('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});
  return ops;
 }
 const curve=await liveStroke(Array.from({length:20},(_,i)=>[x+i*8,y-70*Math.sin(i*Math.PI/25)]));
 assert.ok(curve.includes('quadraticCurveTo'),'live curve should render before release');
 await run("document.querySelector('#undo').click()");
 const line=await liveStroke(Array.from({length:15},(_,i)=>[x+i*9,y+(i>0&&i<14?(i%2?2:-2):0)]));
 assert.deepEqual(line,['lineTo'],'live jittery line should use just its endpoints');
 assert.match(await run("document.querySelector('#snap').textContent"),/Snap to line/);
 assert.equal(await run("document.querySelector('#suggestion').hidden"),false);
 await run("document.querySelector('#snap').click()");
 assert.equal(await run("document.querySelector('#suggestion').hidden"),true);
 assert.ok(await run(alpha)>0);
 await drag([[Math.round(bounds.left+bounds.width*511/1280),y-6],[Math.round(bounds.left+bounds.width*511/1280),y+7]],'right');
 assert.equal(await run(alpha),0);
 await run("document.querySelector('#undo').click()");assert.ok(await run(alpha)>0);
 await run("document.querySelector('#clear').click()");assert.equal(await run(alpha),0);
 await run("document.querySelector('#undo').click()");assert.ok(await run(alpha)>0);
 await run("document.querySelector('#start').click()");
 await until(()=>run("!document.querySelector('#live').hidden && document.querySelector('#status').textContent.includes('Show one hand')"),40000).catch(async()=>{throw Error('Camera init status: '+await run("document.querySelector('#status').textContent"));});
 assert.ok(await run("document.querySelector('#camera').srcObject.getVideoTracks().length===1"));
 await run("document.querySelector('#start').click()");
 assert.equal(await run("document.querySelector('#camera').srcObject===null"),true);
 assert.equal(await run("document.querySelector('#live').hidden"),true);
 assert.deepEqual(issues,[]);
 console.log('Browser smoke passed: mouse draw/snap, erase/undo, clear/undo, fake camera + local model, LIVE and Stop.');
 ws.close();
}finally{child.kill();}
