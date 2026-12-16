import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Gesture, recognise, readHand, distance} from '../assets/geometry.mjs';
test('pinch starts only when armed; release and losing tracking break the stroke',()=>{
 const g=new Gesture();
 assert.equal(g.step({ratio:.1},0).mode,'hover');
 assert.equal(g.step({ratio:.6},16).mode,'hover');
 assert.deepEqual(g.step({ratio:.2},32),{mode:'draw',pressed:true});
 assert.deepEqual(g.step({ratio:.29},40),{mode:'draw',pressed:false});
 assert.equal(g.step({ratio:.45},48).mode,'hover');
 assert.equal(g.step({ratio:.2},67).mode,'draw');
 assert.equal(g.step(null,80).mode,'none');
 assert.equal(g.step({ratio:.2},90).mode,'hover');
});
test('peace gesture has a dwell and releases without remaining in erase mode',()=>{
 const g=new Gesture(); const h={ratio:.5,peace:true};
 assert.equal(g.step(h,0).mode,'hover');
 assert.equal(g.step(h,499).mode,'hover');
 assert.equal(g.step(h,500).mode,'erase');
 assert.equal(g.step({ratio:.5},501).mode,'hover');
});
test('recognises a line, circle and rectangle, leaves scribbles untouched',()=>{
 const line=Array.from({length:20},(_,i)=>({x:i*10,y:i*4+Math.sin(i)}));
 const circle=Array.from({length:65},(_,i)=>({x:240+88*Math.cos(i*Math.PI/32),y:200+90*Math.sin(i*Math.PI/32)}));
 const v=[[60,60],[300,60],[300,190],[60,190],[60,60]];
 const rect=v.slice(0,-1).flatMap(([x,y],i)=>Array.from({length:18},(_,n)=>({x:x+(v[i+1][0]-x)*n/18,y:y+(v[i+1][1]-y)*n/18}))).concat({x:60,y:60});
 for(const [name,p] of [['line',line],['circle',circle],['rectangle',rect]])assert.equal(recognise(p).name,name);
 assert.equal(recognise(circle.map((p,i)=>({...p,y:p.y+45*Math.sin(i*1.3)}))),null);
 assert.equal(recognise([{x:0,y:1}]),null);
});
test('landmark distances use source aspect ratio',()=>{
 const p=Array.from({length:21},()=>({x:0,y:0})); p[9]={x:0,y:.25};p[5]={x:.25,y:.25};p[17]={x:.33,y:.25};p[4]={x:.4,y:.5};p[8]={x:.4,y:.51};
 const result=readHand(p,1280,720);
 assert.ok(result.ratio<.1);assert.equal(result.peace,false);assert.equal(readHand(null,1,1),null);
});
