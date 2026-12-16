// Fit a live stroke in canvas coordinates. Keep its raw samples for Snap.
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function smoothInk(points){
 return points.map((p,i)=>{
  // Small symmetric window: suppress jitter without dragging the tip behind.
  if(i===0||i===points.length-1)return p;
  let x=0,y=0,w=0;
  for(let j=Math.max(0,i-2);j<=Math.min(i+2,points.length-1);j++){
   const weight=3-Math.abs(i-j);
   x+=points[j].x*weight;y+=points[j].y*weight;w+=weight;
  }
  return {x:x/w,y:y/w};
 });
}

export function liveInk(raw,wasCurved=false){
 if(raw.length<2)return {kind:'line',points:raw};
 const a=raw[0], b=raw.at(-1), span=dist(a,b);
 if(raw.length<4&&!wasCurved)return {kind:'line',points:[a,b]};
 const p=smoothInk(raw);
 // Judge the direction using settled samples instead of a single wobbly tip.
 let guide=b;
 if(raw.length>=5){
  const behind=raw.at(-4);
  if(dist(behind,b)<48)guide=mix(p.at(-2),b,.35);
 }
 const dx=guide.x-a.x,dy=guide.y-a.y,len=Math.hypot(dx,dy);
 const tolerance=Math.min(12,Math.max(5,len*.025));
 let over=0,curved=wasCurved,furthest=0;
 for(let i=1;i<p.length-1&&!curved;i++){
  const px=p[i].x-a.x,py=p[i].y-a.y;
  if(len<1){if(Math.hypot(px,py)>tolerance+5)curved=true;continue;}
  const along=(px*dx+py*dy)/len;
  furthest=Math.max(furthest,along);
  const away=Math.abs(px*dy-py*dx)/len;
  if(away>tolerance)over++;else over=0;
  // Sustained departure, a decisive bend, or travelling back along the path.
  if(over>=2||away>tolerance*1.8||furthest-along>Math.max(16,tolerance*2))curved=true;
 }
 if(!curved&&span<20&&p.some(q=>dist(a,q)>span+14))curved=true;
 return curved?{kind:'curve',points:p}:{kind:'line',points:[a,b]};
}
