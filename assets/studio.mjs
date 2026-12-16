import {recognise,readHand,Gesture,distance} from './geometry.mjs';
import {liveInk} from './ink.mjs';
const $=id=>document.getElementById(id);
if (!$('start-overlay')) await new Promise(resolve => {
 const observer = new MutationObserver(() => {
  if ($('start-overlay')) { observer.disconnect(); resolve(); }
 });
 observer.observe(document.documentElement,{childList:true,subtree:true});
});
const [stage,video,ink,ghost,empty,camera,live,cursor,suggestion,snap,keep,undo,clear,start,demo]=
 ['stage','camera','ink','ghost','empty','camera-choice','live','cursor','suggestion','snap','keep','undo','clear','start','demo'].map($);
const ctx=ink.getContext('2d'), preview=ghost.getContext('2d'), W=ink.width,H=ink.height;
const gesture=new Gesture();
let edits=[],active=null,candidate=null,stream=null,detector=null,loadingDetector=null,loop=0,generation=0,cameraMode='off',busy=false,lastTime=-1,lastScan=0,smooth=null,heldClick=false,down=false,lastStatus='';
function say(s){if(lastStatus!==s){$('status').textContent=s;lastStatus=s}}
function ui(){
 stage.classList.toggle('is-live',cameraMode==='live');
 stage.classList.toggle('is-mouse',cameraMode==='mouse');
 empty.hidden=cameraMode!=='off';live.hidden=cameraMode!=='live';
 start.textContent=cameraMode==='live'?'Stop camera':busy?'Starting…':'Start camera';
 start.disabled=busy;demo.disabled=busy;camera.disabled=busy;
 $('start-overlay').disabled=busy;
}
function paint(c,edit,ghosted=false){
 const p=edit.ink?.points??edit.points;if(!p.length)return;
 c.save();c.globalCompositeOperation=edit.type==='erase'?'destination-out':'source-over';
 c.strokeStyle=c.fillStyle=ghosted?'#fff4b9':edit.colour;c.lineWidth=edit.type==='erase'?48:5.5;
 c.lineCap=c.lineJoin='round';if(ghosted){c.setLineDash([10,8]);c.lineWidth=4}
 c.beginPath();if(p.length===1){c.arc(p[0].x,p[0].y,c.lineWidth/2,0,2*Math.PI);c.fill()}
 else{
  c.moveTo(p[0].x,p[0].y);
  if(edit.ink?.kind==='curve'&&p.length>2){
   for(let i=1;i<p.length-1;i++){
    const q=p[i],n=p[i+1];
    c.quadraticCurveTo(q.x,q.y,(q.x+n.x)/2,(q.y+n.y)/2);
   }
   c.lineTo(p.at(-1).x,p.at(-1).y);
  }else for(let i=1;i<p.length;i++)c.lineTo(p[i].x,p[i].y);
  c.stroke();
 }c.restore();
}
function redraw(){
 ctx.clearRect(0,0,W,H);for(const e of edits){if(e.type==='clear')ctx.clearRect(0,0,W,H);else paint(ctx,e)}
 if(active)paint(ctx,active);preview.clearRect(0,0,W,H);if(candidate)paint(preview,{type:'draw',points:candidate.shape.points},true);
 undo.disabled=!edits.length;clear.disabled=!edits.slice(edits.findLastIndex(e=>e.type==='clear')+1).length;
}
function dismiss(){candidate=null;suggestion.hidden=true;redraw()}
function accept(){
 if(!candidate)return;
 const {index,shape}=candidate;edits[index]={...edits[index],points:shape.points,ink:null};
 dismiss();say('Snapped to '+shape.name+'.');
}
function end(offer=true){
 if(!active)return;
 const e=active;active=null;
 if(e.points.length){edits.push(e);if(offer&&e.type==='draw'){
   const shape=recognise(e.ink?.kind==='line'&&e.points.length>=5
     ? e.points.map((_,i)=>{const a=e.points[0],b=e.points.at(-1),t=i/(e.points.length-1);return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};})
     : (e.ink?.points??e.points));
   if(shape){candidate={index:edits.length-1,shape};snap.textContent='Snap to '+shape.name;suggestion.hidden=false;}
 }}
 redraw();
}
function at(type,p){
 if(active?.type!==type){end();if(candidate)dismiss();active={type,points:[p],colour:$('colour').value};}
 else if(distance(active.points.at(-1),p)>=1.5){
   if(active.points.length>=3500){end(false);active={type,points:[p],colour:$('colour').value}}
   else active.points.push(p);
 }
 if(type==='draw')active.ink=liveInk(active.points,active.ink?.kind==='curve');
 redraw();
}
function stagePoint(clientX,clientY){
 const r=stage.getBoundingClientRect();return {x:(clientX-r.left)/r.width*W,y:(clientY-r.top)/r.height*H};
}
function mapTip(v){
 const sw=video.videoWidth||W,sh=video.videoHeight||H,s=Math.max(W/sw,H/sh);
 return {x:(1-v.x)*sw*s+(W-sw*s)/2,y:v.y*sh*s+(H-sh*s)/2};
}
function screen(p){const r=stage.getBoundingClientRect();return {x:r.left+p.x/W*r.width,y:r.top+p.y/H*r.height}}
function hit(p){
 if(!candidate)return null;
 const pos=screen(p), el=document.elementFromPoint(pos.x,pos.y);return el?.closest('#snap,#keep');
}
function cursorAt(p,mode){cursor.hidden=false;cursor.style.left=p.x/W*100+'%';cursor.style.top=p.y/H*100+'%';cursor.className=mode}
function updateHand(h,now){
 const out=gesture.step(h,now);
 if(!h){end();cursor.hidden=true;smooth=null;heldClick=false;say('Show one hand to the camera.');return}
 const p=mapTip(h.tip);
 if(p.x<0||p.x>W||p.y<0||p.y>H){end();cursor.hidden=true;smooth=null;gesture.reset();heldClick=false;return}
 smooth=smooth?{x:smooth.x+(p.x-smooth.x)*.62,y:smooth.y+(p.y-smooth.y)*.62}:p;
 const target=hit(smooth);
 if(out.pressed&&target){target===snap?accept():dismiss();heldClick=true;}
 if(!gesture.pinched)heldClick=false;
 const m=heldClick||target?'hover':out.mode;
 cursorAt(smooth,m);
 if(m==='draw'||m==='erase')at(m,smooth);else end();
 if(candidate)say('Shape detected. Pinch a choice or keep drawing.');
 else say(m==='draw'?'Drawing · release to lift the pen':m==='erase'?'Erasing · lower a finger to stop':gesture.peaceSince!==null?'Hold two fingers to arm the eraser':'Pointer ready · pinch to draw');
}
async function cameraList(){
 if(!navigator.mediaDevices?.enumerateDevices)return;
 try{
 const selected=stream?.getVideoTracks()[0]?.getSettings().deviceId||camera.value;
 const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
 camera.replaceChildren(new Option('Default camera',''),...devices.filter(d=>d.deviceId).map((d,i)=>new Option(d.label||'Camera '+(i+1),d.deviceId)));
 if([...camera.options].some(o=>o.value===selected))camera.value=selected;
 }catch{}
}
async function model(){
 if(detector)return detector;
 if(!loadingDetector)loadingDetector=(async()=>{
  const {FilesetResolver,HandLandmarker}=await import('./vendor/vision_bundle.mjs');
  const files=await FilesetResolver.forVisionTasks('/assets/vendor/wasm');
  return HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'/assets/vendor/hand_landmarker.task'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55});
 })().then(d=>(detector=d)).finally(()=>{loadingDetector=null});
 return loadingDetector;
}
function stop(message='Camera off. Nothing is recorded or uploaded.'){
 ++generation;cancelAnimationFrame(loop);for(const t of stream?.getTracks()||[])t.stop();stream=null;video.srcObject=null;
 gesture.reset();down=false;cursor.hidden=true;smooth=null;heldClick=false;lastTime=-1;lastScan=0;end();cameraMode='off';busy=false;ui();say(message);
}
async function begin(){
 if(cameraMode==='live'){stop();return} if(busy)return;
 if(!navigator.mediaDevices?.getUserMedia){say('Camera access needs a supported browser on localhost. Mouse mode is available.');return}
 if(cameraMode==='mouse'){end();cameraMode='off'}const seq=++generation;busy=true;ui();say('Waiting for camera permission…');
 let media;
 try{
   media=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:1280},height:{ideal:720},...(camera.value?{deviceId:{exact:camera.value}}:{})}});
   if(seq!==generation){media.getTracks().forEach(t=>t.stop());return;}
   stream=media;video.srcObject=stream;await video.play();
   if(seq!==generation)return;
   cameraMode='live';ui();
   const track=stream.getVideoTracks()[0];
   track.addEventListener('ended',()=>{if(seq===generation)stop('The camera disconnected. Start it again to reconnect.');},{once:true});
   cameraList();say('Initialising hand tracking…');
   const d=await model();if(seq!==generation)return;
   busy=false;ui();say('Show one hand to the camera.');
   function tick(now){
     if(seq!==generation)return;
     if(video.readyState>=2&&video.currentTime!==lastTime&&now-lastScan>=29){
       lastTime=video.currentTime;lastScan=now;
       try{const r=d.detectForVideo(video,now);updateHand(readHand(r.landmarks[0],video.videoWidth,video.videoHeight),now);}
       catch{stop('Hand tracking stopped unexpectedly. Retry or choose Mouse mode.');return}
     }
     loop=requestAnimationFrame(tick);
   }
   loop=requestAnimationFrame(tick);
 }catch(e){
   if(seq!==generation)return;
   const hint=e.name==='NotAllowedError'?'Camera permission was denied. Allow it in the browser and try again.':
   e.name==='NotFoundError'?'No camera detected. You can still try Mouse mode.':
   e.name==='NotReadableError'?'The camera is busy or blocked. Close other camera apps and retry.':
   e.name==='OverconstrainedError'?'That camera is unavailable. Choose Default camera and try again.':
   'Could not start hand tracking. Check the local model assets or use Mouse mode.';
   stop(hint);
 }
}
start.addEventListener('click',begin);$('start-overlay').addEventListener('click',begin);
demo.addEventListener('click',()=>{stop();cameraMode='mouse';ui();say('Mouse mode · drag to draw. Shift-drag or right-drag to erase.');});
camera.addEventListener('change',()=>{if(cameraMode==='live'){stop();begin();}});
snap.addEventListener('click',accept);keep.addEventListener('click',dismiss);
undo.addEventListener('click',()=>{end(false);dismiss();edits.pop();redraw();say('Last action undone.');});
clear.addEventListener('click',()=>{end(false);dismiss();edits.push({type:'clear'});redraw();say('Canvas cleared. Undo brings it back.');});
ink.addEventListener('pointerdown',e=>{
 if(cameraMode!=='mouse'||![0,2].includes(e.button))return;
 e.preventDefault();down=true;ink.setPointerCapture(e.pointerId);
 at(e.shiftKey||e.button===2?'erase':'draw',stagePoint(e.clientX,e.clientY));
});
ink.addEventListener('pointermove',e=>{if(down&&active)at(active.type,stagePoint(e.clientX,e.clientY));});
for(const e of ['pointerup','pointercancel','lostpointercapture']) ink.addEventListener(e,()=>{down=false;end();});
ink.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('pagehide',()=>stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream){end();gesture.reset();smooth=null;cursor.hidden=true;}});
navigator.mediaDevices?.addEventListener?.('devicechange',cameraList);
cameraList();ui();

stage.dataset.ready='true';