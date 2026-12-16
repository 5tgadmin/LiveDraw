export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pathLength=p=>p.slice(1).reduce((n,q,i)=>n+distance(p[i],q),0);
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function hull(p){
 const q=[...p].sort((a,b)=>a.x-b.x||a.y-b.y), chain=q=>{
   const t=[]; for(const x of q){while(t.length>1&&cross(t.at(-2),t.at(-1),x)<=0)t.pop();t.push(x)} return t.slice(0,-1)};
 return [...chain(q),...chain(q.reverse())];
}
export function recognise(p){
 if(p.length<5)return null;
 const a=p[0],b=p.at(-1),span=distance(a,b),length=pathLength(p);
 if(length<45)return null;
 if(span>40&&span/length>.94&&Math.max(...p.map(q=>Math.abs(cross(a,b,q))/span))<Math.max(7,span*.065))
   return {name:'line',points:[a,b]};
 const xs=p.map(q=>q.x),ys=p.map(q=>q.y);
 const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
 const dx=x1-x0,dy=y1-y0,D=Math.hypot(dx,dy);
 if(Math.min(dx,dy)<28||span>Math.min(65,D*.23))return null;
 const h=hull(p), edges=[...h]; 
 while(edges.length>4){
   let k=0,best=Infinity; for(let i=0;i<edges.length;i++){
     const prev=edges[(i+edges.length-1)%edges.length],next=edges[(i+1)%edges.length],d=Math.abs(cross(prev,next,edges[i]))/Math.max(1,distance(prev,next));
     if(d<best){best=d;k=i}
   } edges.splice(k,1);
 }
 if(edges.length===4){
   const angles=edges.map((v,i)=>{
     const a=edges[(i+3)%4],b=edges[(i+1)%4];
     return Math.abs((a.x-v.x)*(b.x-v.x)+(a.y-v.y)*(b.y-v.y))/(distance(a,v)*distance(b,v));});
   const segments=edges.map((v,i)=>[v,edges[(i+1)%4]]);
   const errors=p.map(q=>Math.min(...segments.map(([a,b])=>Math.abs(cross(a,b,q))/distance(a,b))));
   const mean=errors.reduce((a,b)=>a+b,0)/p.length;
   const perimeter=pathLength([...edges,edges[0]]);
   if(angles.every(n=>n<.26)&&mean<D*.027&&length/perimeter>.88&&length/perimeter<1.15){
     const c={x:edges.reduce((s,v)=>s+v.x,0)/4,y:edges.reduce((s,v)=>s+v.y,0)/4};
     const u={x:(edges[1].x-edges[0].x+edges[2].x-edges[3].x)/2,y:(edges[1].y-edges[0].y+edges[2].y-edges[3].y)/2};
     const w=Math.hypot(u.x,u.y),ux=u.x/w,uy=u.y/w;
     const hh=Math.abs((edges[3].x-edges[0].x)*-uy+(edges[3].y-edges[0].y)*ux);
     const pts=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>({x:c.x+i*ux*w/2-j*uy*hh/2,y:c.y+i*uy*w/2+j*ux*hh/2}));
     return {name:'rectangle',points:pts};
   }
 }
 if(Math.min(dx,dy)/Math.max(dx,dy)<.77)return null;
 const c={x:(x0+x1)/2,y:(y0+y1)/2},r=(dx+dy)/4;
 const radii=p.map(q=>distance(c,q)/r);
 const error=radii.reduce((sum,d)=>sum+Math.abs(1-d),0)/radii.length;
 if(error>.13||length/(2*Math.PI*r)<.84||length/(2*Math.PI*r)>1.2)return null;
 return {name:'circle',points:Array.from({length:65},(_,i)=>({x:c.x+r*Math.cos(i*Math.PI/32),y:c.y+r*Math.sin(i*Math.PI/32)}))};
}
function extended(p,m,a,b,c){
 const x={x:p[a].x-p[b].x,y:p[a].y-p[b].y}, y={x:p[c].x-p[b].x,y:p[c].y-p[b].y};
 const cos=(x.x*y.x+x.y*y.y)/Math.max(.00001,Math.hypot(x.x,x.y)*Math.hypot(y.x,y.y));
 return cos<-.68&&distance(p[0],p[c])>distance(p[0],p[a])+m*.20;
}
export function readHand(p,width,height){
 if(p?.length<21||!p)return null;
 const q=p.map(t=>({x:t.x*width,y:t.y*height}));
 const palm=Math.max(1,(distance(q[0],q[9])+distance(q[5],q[17]))/2);
 const index=extended(q,palm,5,6,8), middle=extended(q,palm,9,10,12);
 const ring=extended(q,palm,13,14,16), pinky=extended(q,palm,17,18,20);
 return {tip:p[8],ratio:distance(q[4],q[8])/palm, peace:index&&middle&&!ring&&!pinky&&distance(q[8],q[12])>palm*.29};
}
export class Gesture{
 reset(){this.pinched=false;this.armed=false;this.peaceSince=null}
 constructor(){this.reset()}
 step(hand,now){
   if(!hand){this.reset();return {mode:'none',pressed:false}}
   const before=this.pinched;
   this.pinched=hand.ratio<(before ? .35 : .23);
   if(!this.pinched)this.armed=true;
   if(hand.peace&&!this.pinched)this.peaceSince??=now;else this.peaceSince=null;
   if(this.peaceSince!==null)return {mode:now-this.peaceSince>=500?'erase':'hover',pressed:false};
   return {mode:this.pinched&&this.armed?'draw':'hover',pressed:this.pinched&&!before&&this.armed};
 }
}
