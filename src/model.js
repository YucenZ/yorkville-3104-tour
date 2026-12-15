import * as T from 'three'

// Horizontal coordinates follow the source plan, approximately 90 pixels per metre.
export function build(scene,renderer){
 const house=new T.Group(), outside=new T.Group(), roof=new T.Group()
 scene.add(house,outside,roof)
 const barriers=[], materials=new Map(), cube=new T.BoxGeometry(), round=new T.CylinderGeometry(1,1,1,32)
 const white=0xfffcf5, metal=0x989798, ink=0x24242a, walnut=0x80513b, linen=0xb4b3b6
 function texture(draw,size=512){
  const c=document.createElement('canvas');c.width=c.height=size
  draw(c.getContext('2d'))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }
 function wood(floor){
  return new T.MeshLambertMaterial({map:texture(c=>{
   for(let i=0;i<16;i++){
    c.fillStyle=floor?['#806154','#94776a','#896e60','#745a52'][i%4]:'#594842'
    c.fillRect(i*32,0,32,512)
    for(let j=0;j<230;j++){
     c.fillStyle=Math.random()<.5?'#fff1':'#0001'
     c.fillRect(i*32+Math.random()*32,Math.random()*512-80,.8,Math.random()*190)
    }
    if(floor){c.fillStyle='#392d2888';c.fillRect(i*32,0,1,512);c.fillRect(i*32,Math.random()*512,32,1)}
   }
  })})
 }
 const oak=wood(true), dark=wood(false)
 oak.map.repeat.set(1/220,1/300)
 function mesh(g,m,x,y,z,parent=house){
  if(typeof m==='number'){
   if(!materials.has(m)) materials.set(m,new T.MeshLambertMaterial({color:m}))
   m=materials.get(m)
  }
  const a=new T.Mesh(g,m);parent.add(a);a.position.set(x,y,z);return a
 }
 function box(x,y,z,w,h,d,m,r=0,parent=house){
  if(!r){
   const a=mesh(cube,m,x,y,z,parent);a.scale.set(w,h,d);return a
  }
  const g=new T.BoxGeometry(w,h,d,10,10,10),p=g.attributes.position
  const lim=new T.Vector3(w,h,d).multiplyScalar(.5).addScalar(-r),low=lim.clone().negate()
  for(let i=0;i<p.count;i++){
   const v=new T.Vector3().fromBufferAttribute(p,i),q=v.clone().clamp(low,lim)
   v.sub(q).setLength(r).add(q);p.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  return mesh(g,m,x,y,z,parent)
 }
 function cyl(x,y,z,r,h,m){
  const a=mesh(round,m,x,y,z);a.scale.set(r,h,r);return a
 }
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(c=>{
  const g=c.createRadialGradient(128,128,10,128,128,128)
  g.addColorStop(0,'#180904b0');g.addColorStop(1,'#18090400');c.fillStyle=g;c.fillRect(0,0,256,256)
 },256)})
 function shadow(x,z,w,d){
  mesh(new T.PlaneGeometry(w*1.6,d*1.6),shade,x,1.3,z).rotation.x=-Math.PI/2
 }
 const plan=[[244,27],[375,27],[375,85],[520,85],[520,170],[610,170],[610,220],[718,220],[718,402],[988,402],[988,551],[820,719],[680,719],[680,690],[540,690],[540,704],[492,752],[326,752],[280,704],[212,704],[212,263],[244,263]]
 const shape=new T.Shape(plan.map(([x,z])=>new T.Vector2(x,-z)))
 const slab=new T.ShapeGeometry(shape)
 mesh(slab,oak,0,0,0).rotation.x=-Math.PI/2
 mesh(slab,new T.MeshLambertMaterial({color:white,side:T.DoubleSide}),0,242,0,roof).rotation.x=-Math.PI/2
 // Soft edge shading along the skirting and ceiling.
 const plaster=new T.MeshLambertMaterial({map:texture(c=>{
  const wash=c.createLinearGradient(0,0,0,512)
  for(const [y,color] of [[0,'#cbc7c1'],[.08,'#f3f0eb'],[.42,'#fffdf9'],[.88,'#f7f4ef'],[1,'#c8bdb3']])wash.addColorStop(y,color)
  c.fillStyle=wash;c.fillRect(0,0,512,512)
 })})
 const glass=new T.MeshBasicMaterial({color:0xbce4ff,transparent:true,opacity:.09,depthWrite:false})
 function wall([x,z],[u,v],window=false){
  barriers.push([x,z,u,v])
  const l=Math.hypot(u-x,v-z),angle=-Math.atan2(v-z,u-x)
  function beam(y,h,d,m,t=.5,w=l+1){
   box(x+(u-x)*t,y,z+(v-z)*t,w,h,d,m).rotation.y=angle
  }
  if(window){
   beam(17,34,9,white);beam(35,4,17,white);beam(135,200,1,glass)
   beam(234,16,12,white)
   // Raised roller shades sit just inside the glass.
   const blind=box((x+u)/2-(v-z)*7/l,217,(z+v)/2+(u-x)*7/l,l-6,18,3,0xd6d1c9)
   blind.rotation.y=angle
   beam(183,4,5,white)
   const n=Math.ceil(l/125)
   for(let i=0;i<=n;i++)beam(132,192,6,white,i/n,5)
  }else{
   beam(121,242,7,plaster);beam(5,10,10,0xece7df)
  }
 }
 plan.forEach((p,i)=>wall(p,plan[(i+1)%plan.length],[9,10,11,15,16,17].includes(i)))
 for(const chain of [[[375,85],[375,160]],[[375,228],[375,304],[520,304],[520,170]],[[718,402],[605,402],[605,518],[661,518]],[[661,402],[661,530]],[[661,603],[661,690]]]){
  chain.slice(1).forEach((p,i)=>wall(chain[i],p))
 }
 box(291,100,32,81,200,4,0x85878b);box(318,92,36,13,3,5,metal)
 for(const [x,z] of [[375,194],[661,566]]){
  box(x,220,z,9,44,75,white)
  for(const s of [-1,1])box(x,100,z+s*35,11,200,4,white)
 }
 // Open leaves folded back against the walls.
 box(368,98,126,4,196,64,white)
 box(363,91,101,6,3,10,metal)
 for(const z of [527,605]){
  box(681,98,z,34,196,4,white)
  cyl(692,93,z,3,5,metal).rotation.x=Math.PI/2
 }
 // Bath
 box(448,.4,194,139,.8,211,0x47454a)
 box(442,40,114,120,80,45,dark);box(442,81,114,124,5,48,white)
 box(431,84,116,48,2,26,metal);box(431,85,116,44,1,22,0xdce1e2)
 function tap(x,y,z){
  cyl(x,y+9,z,2,18,metal);box(x,y+17,z+5,4,3,12,metal)
 }
 tap(430,85,98)
 const mirror=new T.MeshPhongMaterial({color:0xbacbd2,shininess:90})
 const bathMirror=box(444,147,91,122,96,3,mirror)
 box(444,201,96,104,5,8,new T.MeshBasicMaterial({color:0xfff4dd}))
 for(const x of [475,486]){
  cyl(x,92,114,4,17,0xeae5df);cyl(x,102,114,2,4,metal)
 }
 box(514,156,178,3,3,51,metal)
 box(511,132,180,5,48,32,0xe0d6c9,2)
 shadow(473,178,58,48)
 box(497,38,178,23,76,43,white,4);cyl(473,20,178,21,40,white).scale.x=27
 cyl(472,41,178,20,3,0xf6f4ef).scale.x=26
 box(448,20,267,135,40,63,white,6);box(448,40,267,125,3,54,0xb9ccd0,1)
 box(447,130,299,137,218,2,0x353438);box(509,179,266,19,3,3,metal);cyl(500,177,266,8,3,metal)
 box(447,202,237,138,3,3,metal)
 for(let i=0;i<10;i++)cyl(386+i*5,115,237+i%2*4,4,173,white)
 // Keep the camera outside the full-height cabinets.
 barriers.push([275,265,275,698],[214,265,275,265],[214,698,275,698])
 // Kitchen
 for(const z of [299,365,603,667]){
  box(246,119,z,59,238,65,dark);box(277,101,z,3,51,2,metal)
 }
 box(219,122,484,3,118,172,0xece2d8)
 for(let z=398;z<571;z+=17)box(221,124,z,1,85,.6,0xc2b5a7)
 for(let y=90;y<167;y+=11)box(221,y,484,1,.6,172,0xc2b5a7)
 for(const z of [427,484,541]){
  box(246,40,z,58,80,56,dark);box(239,201,z,44,74,56,dark)
  box(276,70,z,3,2,24,metal);box(262,166,z,2,2,10,metal)
 }
 box(247,82,484,62,5,172,white)
 box(277,46,470,4,37,53,metal);box(280,46,474,2,27,37,ink)
 for(let y=36;y<=56;y+=5)box(280,y,450,2,2,5,white)
 box(249,85,476,43,1,51,ink)
 for(const z of [465,488]){cyl(248,86,z,10,1,metal);cyl(248,87,z,9,1,ink)}
 box(248,85,538,36,2,42,metal);box(248,86,538,32,1,38,0x596269)
 tap(229,86,532)
 box(236,98,415,25,27,17,ink,4);box(250,101,415,10,16,14,metal)
 cyl(257,90,415,5,11,white)
 for(const z of [427,484,541])box(277,60,z,2,2,30,metal)
 box(248,162,478,45,4,66,metal)
 // Lounge
 const rug=new T.MeshLambertMaterial({map:texture(c=>{
  c.fillStyle='#e2d5c4';c.fillRect(0,0,512,512)
  for(let j=0;j<512;j+=3){
   c.fillStyle='#745d481c';c.fillRect(0,j,512,1);c.fillRect(j,0,1,512)
  }
  c.strokeStyle='#b9a892';c.lineWidth=3;c.strokeRect(15,15,482,482)
 })})
 box(465,.6,427,191,1,149,rug)
 shadow(465,520,194,85)
 for(const x of [385,545])for(const z of [494,549])cyl(x,10,z,3,20,walnut)
 box(465,23,520,190,23,78,linen,7)
 box(465,54,552,188,58,17,linen,8)
 for(const x of [425,505]){
  box(x,39,512,79,17,58,0xcac8c9,8)
  box(x,62,539,79,46,16,linen,8).rotation.x=.14
 }
 for(const x of [378,552])box(x,47,520,15,48,80,linen,7)
 for(const [x,m] of [[524,0x70704b],[499,white],[406,0xe1bc99]]){
  const pillow=box(x,64,520,36,36,15,m,7);pillow.rotation.set(.26,.18,.25)
 }
 shadow(460,420,95,84)
 for(let i=0;i<3;i++){
  const a=i*2.094;cyl(460+26*Math.cos(a),18,420+26*Math.sin(a),3,36,walnut)
 }
 cyl(460,37,420,45,3,new T.MeshPhongMaterial({color:0x92a9ae,transparent:true,opacity:.45}))
 box(460,41,420,24,5,19,white)
 shadow(448,330,144,50)
 box(448,28,327,132,56,36,walnut)
 for(let x=405;x<500;x+=43)box(x,28,346,42,53,2,0x986347)
 box(448,119,310,115,67,5,ink)
 const photo=new T.TextureLoader().load('photos/13-bedroom.jpeg');photo.colorSpace=T.SRGBColorSpace
 photo.repeat.set(.32,.29);photo.offset.set(.12,.32)
 box(448,119,313,110,62,1,new T.MeshBasicMaterial({map:photo}))
 const art=new T.TextureLoader().load('photos/11-living-room.jpeg')
 art.colorSpace=T.SRGBColorSpace
 art.repeat.set(.13,.26);art.offset.set(.171,.475)
 box(600,134,460,3,91,89,walnut)
 mesh(new T.PlaneGeometry(86,88),new T.MeshLambertMaterial({map:art}),598,134,460).rotation.y=-Math.PI/2
 const glow=new T.MeshBasicMaterial({color:0xffe6bb})
 cyl(581,2,519,15,4,ink);cyl(581,82,519,1.5,164,ink);cyl(581,161,519,17,24,glow)
 // Dining and workspace
 function vase(x,y,z){
  cyl(x,y+8,z,6,16,0x504943)
  for(let j=-2;j<=2;j++){
   cyl(x+j*2,y+22,z,.6,19,0x758348).rotation.z=-j*.14
   box(x+j*4,y+32-Math.abs(j)*2,z,7,8,7,j%2?0xf2c3a1:white,3)
  }
 }
 function chair(x,z,s,m){
  shadow(x,z,45,45)
  for(const i of [-16,16])for(const j of [-15,15])cyl(x+i,20,z+j,1.6,40,walnut)
  box(x,42,z,44,8,43,m,4);box(x+s*20,59,z,8,34,46,m,4)
 }
 shadow(407,688,100,100)
 cyl(407,2,688,23,4,white);cyl(407,34,688,5,66,white);cyl(407,68,688,46,4,white)
 vase(407,70,688)
 for(const s of [-1,1])chair(407+s*58,688,s,0xaaa09d)
 box(597,68,627,47,5,101,white)
 for(const z of [580,674])box(597,33,z,45,66,4,white)
 chair(547,626,-1,ink)
 box(655,121,645,3,70,61,metal)
 box(652,121,645,2,67,58,0xc9d2d2)
 box(602,91,625,4,35,52,ink);box(592,72,625,22,3,52,metal)
box(599,92,625,1,30,47,0x50657b)
 for(let j=0;j<4;j++)box(592+j*2,74,625,1,1,44,ink)
 for(const z of [654,663,672])cyl(600,78,z,4,15,0xd4bfa3)
 // Bedroom and open sleeping alcove
 // Bake the room reflection only when the lighting changes.
 const capture=new T.WebGLCubeRenderTarget(128)
 const probe=new T.CubeCamera(2,60000,capture)
 probe.position.set(672,123,461)
 const silver=new T.MeshBasicMaterial({color:0xe8f2ff,envMap:capture.texture})
 const bathCapture=new T.WebGLCubeRenderTarget(128)
 const bathProbe=new T.CubeCamera(2,60000,bathCapture)
 bathProbe.position.set(444,147,95)
 bathMirror.material.envMap=bathCapture.texture
 const panels=[433,490].map(z=>box(667,105,z,4,206,54,silver))
 box(670,106,462,4,210,2,metal)
 function bed(x,z,w,d,m){
  shadow(x,z+d/2,w,d)
  box(x,15,z+d/2,w,30,d,m,8);box(x,56,z,w,108,14,m,7)
  box(x,41,z+d/2,w-5,28,d-5,white,11)
  box(x,54,z+d*.64,w-3,13,d*.7,0xf6f3ed,6)
  for(const s of [-1,1]){
   box(x+s*w*.22,76,z+23,w*.43,45,18,white,9).rotation.x=-.27
   box(x+s*w*.2,72,z+40,39,29,14,0xb49c89,6).rotation.x=-.25
  }
 }
 bed(814,416,147,185,0x506a7d)
 for(const x of [711,915]){
  box(x,26,434,43,52,41,walnut)
  for(const y of [19,42])box(x,y,455,19,3,3,0xdfb083)
  vase(x,52,434)
 }
 for(let i=0;i<3;i++)box(814,65+i*7,555,44-i*5,7,32,white,3)
 bed(618,233,176,158,0x898a70)
 for(const x of [539,697])box(x,58,266,17,44,65,0x898a70,7)
 box(565,24,199,65,48,41,walnut)
 vase(565,48,195)
 for(const x of [711,915])shadow(x,434,55,52)
 for(const z of [444,460,476,492])box(666,211,z,5,3,14,metal)
 // A pair of abstract prints above the upholstered headboard.
 for(const x of [785,843]){
  box(x,156,407,47,60,3,walnut)
  box(x,156,409,44,57,1,white)
  box(x,156,410,35,47,1,new T.MeshLambertMaterial({map:art}))
 }
 // Skyline
 function cityMap(night){
  return texture(c=>{
   c.fillStyle=night?'#172238':'#bbcbd7';c.fillRect(0,0,512,512)
   for(let x=0;x<512;x+=32)for(let y=0;y<512;y+=10){
    c.fillStyle=night?(Math.random()<.24?'#ffd48c':'#233551'):(Math.random()<.5?'#708da7':'#819ab1')
    c.fillRect(x,y,29,8)
   }
  })
 }
 const sky=new T.MeshBasicMaterial({side:T.BackSide,fog:false,map:texture(c=>{
  const gradient=c.createLinearGradient(0,0,0,512)
  gradient.addColorStop(0,'#3879c3')
  gradient.addColorStop(.49,'#effaff')
  gradient.addColorStop(1,'#b7c4d0')
  c.fillStyle=gradient;c.fillRect(0,0,512,512)
 })})
 mesh(new T.SphereGeometry(41000,32,24),sky,0,0,0,outside)
 const day=cityMap(false),night=cityMap(true)
 const facade=new T.MeshBasicMaterial({map:day})
 const city=new T.InstancedMesh(cube,facade,360);outside.add(city)
 const dummy=new T.Object3D()
 for(let i=0;i<360;i++){
  const a=i*2.4,r=3400+Math.random()*24000,h=3000+Math.random()*9500
  dummy.position.set(600+Math.sin(a)*r,h/2-9100,400+Math.cos(a)*r)
  dummy.scale.set(500+Math.random()*1400,h,600+Math.random()*1000);dummy.updateMatrix()
  city.setMatrixAt(i,dummy.matrix)
  city.setColorAt(i,new T.Color().setScalar(.48+Math.random()*.52))
 }
 box(0,-9099,0,80000,10,80000,0x536479,0,outside)
 const ambient=new T.HemisphereLight(0xffffff,0xffe5d6,2),sun=new T.DirectionalLight()
 scene.add(ambient,sun)
 const lamps=[[500,490],[444,190],[810,520],[618,324]].map(([x,z])=>{
  const light=new T.PointLight(0xffd39a,1,440,0);light.position.set(x,207,z);scene.add(light)
  box(x,240,z,16,3,16,glow,0,roof);return light
 })
 function time(name){
  const n=name==='night',s=name==='sunset'
  scene.background=new T.Color(n?0x101b39:s?0xffbb8f:0xc7e5ff)
  scene.fog=new T.FogExp2(scene.background, .000042)
  sky.color.set(n?0x172348:s?0xffb389:0xffffff)
  facade.map=n?night:day;facade.color.set(s?0xffb697:0xffffff)
  ambient.intensity=n?.36:s?1.28:2.26
  sun.position.set(s?-4:2,s?1:5,4);sun.color.set(s?0xffaa64:0xfff7eb)
  sun.intensity=n?.11:s?1.85:1.17
  lamps.forEach(l=>l.intensity=n?1.65:s?.85:.29)
  if(renderer){
   roof.visible=outside.visible=true
   panels.forEach(p=>p.visible=false)
   bathMirror.visible=false
   bathProbe.update(renderer,scene)
   bathMirror.visible=true
   probe.update(renderer,scene)
   panels.forEach(p=>p.visible=true)
  }
 }
 return {barriers,time,cutaway(on){roof.visible=outside.visible=!on;scene.background.set(on?0xe1ded8:scene.fog.color)}}
}
