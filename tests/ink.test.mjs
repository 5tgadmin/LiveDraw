import test from 'node:test';
import assert from 'node:assert/strict';
import {liveInk,smoothInk} from '../assets/ink.mjs';

test('noisy lines draw directly between the start and current tip at every sample',()=>{
 const p=Array.from({length:36},(_,i)=>({x:i*8,y:200+(i%2?3:-3)}));
 for(let n=2;n<=p.length;n++){
  const r=liveInk(p.slice(0,n));
  assert.equal(r.kind,'line','sample '+n);
  assert.deepEqual(r.points,[p[0],p[n-1]]);
 }
});
test('deliberate arc becomes a curve before release and keeps both endpoints',()=>{
 const p=Array.from({length:37},(_,i)=>({x:i*7,y:100+85*Math.sin(i*Math.PI/36)+(i%2?2:0)}));
 const r=liveInk(p.slice(0,25));
 assert.equal(r.kind,'curve');
 assert.equal(r.points[0],p[0]);
 assert.equal(r.points.at(-1),p[24]);
 assert.ok(Math.max(...r.points.map(q=>q.y))>175);
 assert.equal(liveInk(p,true).kind,'curve');
});
test('smoothing reduces local jitter without moving the stroke endpoints',()=>{
 const p=Array.from({length:20},(_,i)=>({x:i*10,y:i%2?5:-5}));
 const s=smoothInk(p);
 assert.equal(s[0],p[0]); assert.equal(s.at(-1),p.at(-1));
 assert.ok(s.slice(2,-2).every(q=>Math.abs(q.y)<2));
});
test('loop and backtracking strokes are not flattened',()=>{
 const ring=Array.from({length:41},(_,i)=>({x:60*Math.cos(i*Math.PI/20),y:60*Math.sin(i*Math.PI/20)}));
 assert.equal(liveInk(ring).kind,'curve');
 const back=[0,10,20,40,60,75,61,40,30,20].map(x=>({x,y:0}));
 assert.equal(liveInk(back).kind,'curve');
});
