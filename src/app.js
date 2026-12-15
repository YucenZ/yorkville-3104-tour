import {views,portrait} from './views.js'
import * as T from 'three'
import {PointerLockControls} from 'three/addons/controls/PointerLockControls.js'
import {build} from './model.js'

const $=s=>document.querySelector(s), id=s=>$('#'+s)
const photos=await (await fetch('photos/manifest.json')).json()
const url=n=>'photos/'+photos[n-1].file
const params=new URLSearchParams(location.search)
let photo=Number(params.get('photo'))
let current=1
function show(n){
 current=(n+photos.length-1)%photos.length+1
 id('photo').src=url(current)
 id('photo').alt=photos[current-1].caption
 id('count').textContent=current+' / '+photos.length
 $('dialog').showModal()
}
for(const n of [2,12,3,8,4]){
 const img=new Image()
 img.src=url(n);img.alt=photos[n-1].caption;img.onclick=()=>show(n)
 img.tabIndex=0;img.setAttribute('role','button')
 img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(n)}}
 id('gallery').append(img)
}
$('dialog').onkeydown=e=>{
 if(e.key==='ArrowRight')show(current+1)
 if(e.key==='ArrowLeft')show(current-1)
}
id('all').onclick=()=>show(1)
id('prev').onclick=()=>show(current-1)
id('next').onclick=()=>show(current+1)
id('closePhoto').onclick=()=>$('dialog').close()
id('save').onclick=()=>{
 const saved=localStorage.yorkville!=='yes'
 localStorage.yorkville=saved?'yes':'no'
 updateSave()
}
function updateSave(){id('save').textContent=localStorage.yorkville==='yes'?'♥  Saved':'♡  Save'}
updateSave()

const tour=id('tour'),card=$('article'),rooms=id('rooms')
const stops=[
 ['Living room',2,[556,376],[444,80,536]],
 ['Dining nook',3,[410,590],[407,95,690]],
 ['Kitchen',8,[394,404],[245,109,488]],
 ['Bedroom 1',12,[709,625],[824,80,480]],
 ['Bedroom 2',22,[532,366],[684,72,301]],
 ['Bathroom',4,[356,191],[460,91,198]],
 ['Den',22,[460,402],[645,90,307]],
 ['Work desk',16,[492,562],[598,96,667]]
]
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const find=name=>stops.findIndex(([s])=>slug(s)===slug(name))
let renderer,scene,camera,model,controls,orbit=false,flight,guide,drag
let azimuth=0,elevation=1.26,zoom=1,clock='day',last=0
const keys=new Set(),pins=[],vec=(x,z)=>new T.Vector3(x,139,z)
const pos=vec(...stops[0][2])
function button(parent,name,fn){
 const b=document.createElement('button');b.textContent=name;b.onclick=fn;id(parent).append(b);return b
}
function release(){
 keys.clear()
 if(controls?.isLocked)controls.unlock()
}
function stop(){
 if(!guide)return
 clearTimeout(guide);guide=null;id('guide').textContent='▶  Guided tour'
}
function open(){
 tour.hidden=false;document.body.style.overflow='hidden'
 if(renderer){resize();return}
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{antialias:true})
 if(!context){
  id('status').textContent='This tour needs WebGL 2. Enable hardware acceleration or return to the listing to browse photos.'
  for(const s of ['.bottom','#times','#mode','#map'])$(s).style.display='none'
  return
 }
 renderer=new T.WebGLRenderer({canvas,context,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 tour.prepend(canvas)
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(73,1,1,60000)
 camera.rotation.order='YXZ'
 controls=new PointerLockControls(camera,canvas)
 model=build(scene,renderer,photo)
 if(params.get('clean')==='1')tour.classList.add('clean')
 stops.forEach(([name],i)=>{
  button('rooms',name,()=>visit(i))
  pins.push(button('pins',name,()=>visit(i)))
 })
 canvas.onpointerdown=e=>{
  if(controls.isLocked)return
  rooms.hidden=card.hidden=true;stop();flight=null
  drag={x:e.clientX,y:e.clientY,moved:false}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!drag)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag={x:e.clientX,y:e.clientY,moved:true}
  if(orbit){
   azimuth-=dx*.008;elevation=T.MathUtils.clamp(elevation+dy*.006,.36,1.55)
  }else{
   camera.rotation.y-=dx*.004;camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-dy*.004,-1.53,1.53)
  }
 }
 canvas.onpointerup=e=>{
  if(drag&&!drag.moved&&!orbit&&e.pointerType==='mouse'&&canvas.requestPointerLock){
   canvas.requestPointerLock()?.catch(()=>{})
  }
  drag=null
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onwheel=e=>{if(orbit)zoom=T.MathUtils.clamp(zoom+e.deltaY*.001,.65,1.9)}
 const start=Math.max(0,find(params.get('room')||''))
 pos.copy(vec(...stops[start][2]))
 camera.position.copy(pos);camera.lookAt(...stops[start][3])
 if(views[photo]){
  const [x,y,z,u,v,w]=views[photo]
  camera.position.set(x,y,z);pos.copy(camera.position);camera.lookAt(u,v,w)
 }
 setTime(params.get('time')||'day')
 mode(params.get('mode')==='orbit')
 resize()
 id('status').hidden=true
 window.__tour={ready:true,mode:()=>orbit?'orbit':'walk',position:()=>camera.position.toArray(),
  goTo:name=>{const i=find(name);if(i>=0)visit(i)},setTime}
 requestAnimationFrame(render)
}
function resize(){
 if(!camera)return
 camera.aspect=innerWidth/innerHeight
 camera.fov=orbit?43:innerWidth<650?85:73
 if(views[photo]&&!orbit){
  camera.fov=views[photo][6]
  if(portrait(photo)&&tour.classList.contains('clean')){
   camera.aspect=2/3
   renderer.setSize(innerHeight*camera.aspect,innerHeight)
   renderer.domElement.style.left=(innerWidth-innerHeight*camera.aspect)/2+'px'
   camera.updateProjectionMatrix();return
  }
 }
 renderer.domElement.style.left='0'
 camera.updateProjectionMatrix()
 renderer.setSize(innerWidth,innerHeight)
}
addEventListener('resize',resize)
function setTime(name){
 clock=['day','sunset','night'].includes(name.toLowerCase())?name.toLowerCase():'day'
 model.time(clock);model.cutaway(orbit)
 for(const b of id('times').children)b.classList.toggle('active',b.textContent.toLowerCase()===clock)
}
for(const b of id('times').children)b.onclick=()=>setTime(b.textContent)
let facing
function mode(on){
 release();stop();flight=null;rooms.hidden=card.hidden=true
 if(on&&!orbit)facing=camera.quaternion.clone()
 if(!on&&orbit){camera.position.copy(pos);camera.quaternion.copy(facing)}
 orbit=on;model.cutaway(on);resize()
 $('#mode span').textContent=on?'Walk':'Dollhouse'
 id('mode').setAttribute('aria-label',on?'Walk':'Dollhouse')
 id('mode').title=on?'Walk':'Dollhouse'
 id('map').hidden=on
 id('move').style.visibility=on?'hidden':'visible'
 id('help').textContent=on?'Drag to orbit · Scroll to zoom · O to walk':
 matchMedia('(pointer:coarse)').matches?'Drag to look · Hold ↑ to walk':'Click to look · WASD / arrows to walk · Shift to run · O to orbit · Esc to release'
}
id('mode').onclick=()=>mode(!orbit)
id('list').onclick=()=>{rooms.hidden=!rooms.hidden;card.hidden=true;flight=null;stop()}
id('dismiss').onclick=()=>card.hidden=true
id('back').onclick=()=>{
 release();stop();flight=drag=null;rooms.hidden=card.hidden=tour.hidden=true;document.body.style.overflow=''
 history.replaceState(null,'',location.pathname)
}
id('explore').onclick=open
id('guide').onclick=()=>{
 if(guide){stop();flight=null;return}
 mode(false);id('guide').textContent='Ⅱ  Stop tour'
 function next(i){
  if(i===stops.length)return stop()
  visit(i,true)
  guide=setTimeout(()=>next(i+1),flight.duration+4200)
 }
 next(0)
}

// Visibility graph through door centres and corridor bends.
function clear(a,b,r=17){
 for(const [x,z,u,v] of model.barriers){
  const dx=u-x,dz=v-z
  const t=T.MathUtils.clamp(((a-x)*dx+(b-z)*dz)/(dx*dx+dz*dz),0,1)
  if(Math.hypot(a-x-t*dx,b-z-t*dz)<r)return false
 }
 return true
}
function visible(a,b,r){
 const steps=Math.ceil(a.distanceTo(b)/6)
 for(let j=1;j<steps;j++){
  const p=a.clone().lerp(b,j/steps)
  if(!clear(p.x,p.z,r))return false
 }
 return true
}
function route(goal){
 const nodes=[pos.clone(),goal,...[[334,194],[408,194],[330,349],[542,350],[570,554],[703,565],[573,602],[566,373]].map(p=>vec(...p))]
 const dist=nodes.map(()=>Infinity),prev=[],done=new Set()
 dist[0]=0
 while(done.size<nodes.length){
  let i=-1
  nodes.forEach((_,j)=>{if(!done.has(j)&&(i<0||dist[j]<dist[i]))i=j})
  if(i===1)break
  done.add(i)
  nodes.forEach((b,j)=>{
   const d=dist[i]+nodes[i].distanceTo(b)
   if(d<dist[j]&&visible(nodes[i],b,16)){dist[j]=d;prev[j]=i}
  })
 }
 const path=[]
 for(let i=1;i!=null;i=prev[i])path.unshift(nodes[i])
 return path
}
function visit(i,auto=false){
 if(orbit)mode(false)
 photo=0;resize()
 if(!auto)stop()
 release();card.hidden=rooms.hidden=true
 const [name,n,p,target]=stops[i],goal=vec(...p)
 const end=camera.clone();end.position.copy(goal);end.lookAt(...target)
 const path=route(goal),curve=new T.CurvePath()
 for(let j=1;j<path.length;j++)curve.add(new T.LineCurve3(path[j-1],path[j]))
 const length=curve.getLength()||0
 flight={start:performance.now(),duration:850+length*2,curve,length,goal,from:camera.quaternion.clone(),to:end.quaternion}
 $('article img').src=url(n);$('article img').alt=name
 $('article h3').textContent=name;$('article p').textContent=photos[n-1].caption
 $('article small').textContent='0'+(i+1)+' / 08'
}
function walk(dt){
 const pressed=(...codes)=>+codes.some(k=>keys.has(k))
 const f=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')
 const s=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')
 if(!f&&!s)return
 flight=null;stop();card.hidden=rooms.hidden=true
 const speed=dt*(pressed('ShiftLeft','ShiftRight')?300:155)/Math.hypot(s,f)
 const a=camera.rotation.y
 const x=pos.x+speed*(s*Math.cos(a)-f*Math.sin(a))
 const z=pos.z-speed*(s*Math.sin(a)+f*Math.cos(a))
 if(clear(x,pos.z))pos.x=x
 if(clear(pos.x,z))pos.z=z
 camera.position.copy(pos)
}
addEventListener('keydown',e=>{
 if(tour.hidden||!renderer)return
 if(e.code==='KeyO'&&!e.repeat)mode(!orbit)
 if(e.code==='Escape'){release();stop();flight=null;card.hidden=rooms.hidden=true}
 if(e.code.startsWith('Arrow'))e.preventDefault()
 keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',release)
id('move').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);keys.add('KeyW')}
id('move').onlostpointercapture=()=>keys.delete('KeyW')
function render(now){
 requestAnimationFrame(render)
 if(tour.hidden)return
 // Keep stationary views responsive to late-loading textures at a lower frame rate.
 if(!flight&&!drag&&!keys.size&&!controls.isLocked&&now-last<65)return
 const dt=Math.min(.04,(now-last)/1000);last=now
 if(orbit){
  const d=zoom*1210/Math.min(1,camera.aspect)
  camera.position.setFromSphericalCoords(d,Math.PI/2-elevation,azimuth).add(new T.Vector3(600,80,400))
  camera.lookAt(600,80,400)
 }else{
  walk(dt)
  if(flight){
   const {start,duration,length,curve,goal,from,to}=flight
   const t=T.MathUtils.smoothstep(now-start,0,duration)
   pos.copy(length?curve.getPoint(t):goal)
   camera.position.copy(pos);camera.quaternion.slerpQuaternions(from,to,t)
   if(t===1){flight=null;card.hidden=false}
  }
  Object.assign($('#map i').style,{left:pos.x/12+'%',top:pos.z/7.97+'%',rotate:-camera.rotation.y+'rad'})
 }
 renderer.render(scene,camera)
 const used=[]
 pins.forEach((b,i)=>{
  const p=new T.Vector3(...stops[i][3])
  if(i===2)p.x=285
  if(i===7)p.set(598,99,667)
  if(orbit){p.y=245;if(i===6)p.set(567,245,370)}
  const hidden=flight||controls.isLocked||!rooms.hidden||!card.hidden||(!orbit&&!visible(pos,p,5))
  p.project(camera)
  const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2
  b.hidden=!!hidden||Math.abs(p.z)>1||x<55||x>innerWidth-55||y<90||y>innerHeight-130||used.some(([a,c])=>Math.abs(a-x)<112&&Math.abs(c-y)<35)
  if(!b.hidden){used.push([x,y]);b.style.left=x+'px';b.style.top=y+'px'}
 })
}
if(views[photo]||['room','time','mode'].some(k=>params.has(k)))open()
