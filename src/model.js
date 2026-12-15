import * as T from 'three'

// Horizontal coordinates follow the source plan, approximately 90 pixels per metre.
export function build(scene,renderer,reference){
 let seed=3104
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const house=new T.Group(), outside=new T.Group(), roof=new T.Group()
 scene.add(house,outside,roof)
 const barriers=[], materials=new Map(), cube=new T.BoxGeometry(), round=new T.CylinderGeometry(1,1,1,32)
 const brass=0xb68c58,steel=0xc4c2bd
 const white=0xfffcf5, metal=0x989798, ink=0x24242a, walnut=0x80513b, linen=fabric(0x999ca6)
 function texture(draw,size=512){
  const c=document.createElement('canvas');c.width=c.height=size
  draw(c.getContext('2d'))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }
 function fabric(color){
  const mat=new T.MeshLambertMaterial({color,map:texture(c=>{
   c.fillStyle='#fff';c.fillRect(0,0,512,512)
   for(let i=0;i<512;i+=2){
    c.fillStyle='#756e671b';c.fillRect(i,0,1,512);c.fillRect(0,i,512,1)
   }
   for(let i=0;i<13000;i++)c.fillRect(random()*512,random()*512,2,3)
  })})
  mat.userData.preview=true
  return mat
 }
 // Long grain runs from the entry to the bay. Stagger the short end joints.
 function wood(floor){
  const size=1024,count=floor?12:5,width=size/count
  const map=texture(c=>{
   for(let i=0;i<count;i++){
    const left=width*i
    const palette=floor?['#624e46','#71594d','#58453d','#785e51','#684f45'] : ['#604f48','#5b4c47','#63514a']
    c.fillStyle=palette[Math.floor(random()*palette.length)]
    c.fillRect(left,0,width+1,size)
    for(let j=0;j<width*3;j++){
     c.fillStyle=random()<.5?'#ffede30b':'#210f0e11'
     const x=left+random()*width, y=random()*size
     const span=random()*310+50
     for(let k=0;k<span;k+=10)c.fillRect(x+1.6*Math.sin((y+k)/79+i), (y+k)%size,1,11)
    }
    if(!floor)continue
    const joint=Math.floor(random()*512)
    c.fillStyle='#241b19a8'
    c.fillRect(left,0,1.6,size)
    for(const y of [joint,joint+512])c.fillRect(left,y,width,1.6)
    c.fillStyle='#ffeed940';c.fillRect(left+2,0,1,size)
   }
  },size)
  if(floor)map.repeat.set(1/174,1/236)
  map.anisotropy=4
  return new T.MeshPhongMaterial({map,specular:floor?0x282421:0x161414,shininess:floor?34:18})
 }
 const oak=wood(true),dark=wood(false)
 function mesh(g,m,x,y,z,parent=house){
  if(typeof m==='number'){
   if(!materials.has(m)) materials.set(m,new T.MeshLambertMaterial({color:m}))
   m=materials.get(m)
  }
  const a=new T.Mesh(g,m);parent.add(a);a.position.set(x,y,z);return a
 }
 const rounded=new Map()
 function box(x,y,z,w,h,d,m,r=0,parent=house){
  if(!r){
   const a=mesh(cube,m,x,y,z,parent);a.scale.set(w,h,d);return a
  }
  const key=[w,h,d,r].join('/')
  if(rounded.has(key))return mesh(rounded.get(key),m,x,y,z,parent)
  const g=new T.BoxGeometry(w,h,d,8,8,8),p=g.attributes.position
  rounded.set(key,g)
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
   const bay=x<650,top=bay?203:241
   beam(top-5,11,10,white)
   const blind=box((x+u)/2-(v-z)*6/l,top-7,(z+v)/2+(u-x)*6/l,l-2,9,7,0xe7e6e3,1)
   blind.rotation.y=angle
   beam(top-12,1.3,8,metal)
   if(!bay)beam(183,3,5,white)
   if(x===988&&u===988)beam(63,3,5,white)
   for(const t of [.946,.954])beam(top-58,93,.5,0xbebbb4,t,.3)
   const n=l>200?2:1
   for(let i=0;i<=n;i++)beam((top+34)/2,top-34,6,white,i/n,3.2)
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
 box(291,100,35,66,173,2,0x777a80)
 box(291,139,37,2,2,1,brass)
 for(const x of [248,334])box(x,101,33,5,202,6,white)
 box(291,202,33,91,5,6,white)
 for(const z of [78,90])box(350,27,z,20,4,9,white,2)

 box(291,1,56,88,2,47,0x80746b)
 for(let x=250;x<334;x+=4)box(x,2,56,1,.4,47,0xb6a999)
 for(const z of [59,120]){
  box(365,85,z,3,170,3,ink);box(338,22,z,3,44,3,ink)
 }
 for(const y of [6,24,44])box(351,y,90,31,3,65,ink)
 for(const y of [108,151,169]){
  box(365,y,90,3,4,63,ink)
  for(const z of [68,90,112])box(359,y, z,12,2,2,ink)
 }
 box(370,128,141,2,29,20,white)
 barriers.push([335,55,335,124],[335,124,375,124])
 box(408,97,232,64,194,4,white)
 box(433,90,228,10,2,4,metal)
 for(const z of [527,605]){
  box(681,98,z,34,196,4,white)
  cyl(692,93,z,3,5,metal).rotation.x=Math.PI/2
 }
 const tubes=new Map(),flower=new T.IcosahedronGeometry(1,0)
 // Bath
 box(448,.4,194,139,.8,211,0x47454a)
 for(let z=100;z<300;z+=29)box(448,.85,z,139,.1,.5,metal)
 cyl(495,22,151,7,44,ink);cyl(494,58,149,6,12,white).rotation.z=Math.PI/2
 cyl(503,11,222,6,22,white);cyl(503,31,222,1,20,metal)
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
 cyl(508,148,134,9,2,metal).rotation.z=1.57
 for(const x of [404,431,458,485])cyl(x,196,101,6,13,white)
 box(484,43,138,48,70,2,0x231c19)
 box(484,43,140,48,3,5,dark)
 for(const x of [410,428])box(x,75,138,6,2,3,steel)
 vase(501,84,111,true)
 shadow(473,178,58,48)
 box(497,38,178,23,76,43,white,4);cyl(473,20,178,21,40,white).scale.x=27
 cyl(472,41,178,20,3,0xf6f4ef).scale.x=26
 box(448,20,267,135,40,63,white,6);box(448,40,267,125,3,54,0xb9ccd0,1)
 box(447,130,299,137,218,2,0x353438);box(509,179,266,19,3,3,metal);cyl(500,177,266,8,3,metal)
 box(447,202,237,138,3,3,metal)
 for(let i=0;i<10;i++)cyl(465+i*5,115,237+i%2*4,4,173,white)
 // Keep the camera outside the full-height cabinets.
 barriers.push([275,265,275,698],[214,265,275,265],[214,698,275,698])
 // Kitchen
 for(const z of [299,365,603,667]){
  box(246,98,z,59,184,64,dark);box(246,214,z,59,47,64,dark)
  box(276,192,z,3,1.5,5,steel)
 }
 box(244,3,482,55,6,432,ink)
 box(277,84,603,3,1,64,ink)
 box(280,76,603,2,1.5,46,steel)
 box(280,122,577,2,59,1.5,steel)
 for(const y of [2,4,6])box(272,y,603,2,1,47,metal)
 box(219,122,484,3,118,172,0xfffaf6)
 for(let z=398;z<571;z+=14)box(221,124,z,1,85,.6,0xd9cfc4)
 for(let y=90;y<167;y+=7)box(221,y,484,1,.6,172,0xd9cfc4)
 for(const z of [427,484,541]){
  box(246,42,z,58,76,56,dark);box(246,201,z,58,74,56,dark)
  box(276,166,z,3,1,5,steel)
 }
 for(const [z,y] of [[425,61],[425,26],[484,27],[541,48]]){
  box(275.5,y,z,1,1,55,ink);box(277,y-2,z,3,1,5,steel)
 }
 box(278,43,541,3,1.6,36,steel)
 box(247,82,484,62,5,172,white)
 box(277,52,484,4,44,55,steel);box(280,52,489,2,29,34,0x231e20)
 box(280,64,463,2,5,8,ink)
 for(let y=42;y<=60;y+=3)box(280,y,463,2,.7,7,metal)
 cyl(282,51,463,2.5,3,white).rotation.z=1.57
 box(249,85,481,43,1,42,ink)
 for(const x of [237,256]){
  cyl(x,86,481,9,.5,metal);cyl(x,86.4,481,8,.5,ink)
  cyl(268,87,481+(x-246),2,2,steel)
 }
 box(248,85,538,36,2,42,metal);box(248,86,538,32,1,38,0x596269)
 cyl(225,96,532,1.7,22,metal)
 mesh(new T.TorusGeometry(7,1.6,8,24,Math.PI),metal,232,107,532).rotation.y=.6
 cyl(238,104,528,1.8,7,metal)
 cyl(227,134,524,1.5,2,metal).rotation.z=1.57
 box(224,122,524,2,31,22,0x56885a);box(225,122,524,1,30,21,white)
 for(const z of [435,510]){
  box(223,98,z,2,11,7,white)
  for(const y of [96,100])box(224,y,z,1,2,3,metal)
 }
 cyl(228,93,558,4,16,0x9bc6ac);box(234,89,558,4,9,12,0x33685a)
 box(237,98,417,28,26,17,ink,5);box(237,95,417,24,19,18,steel)
 for(let y=89;y<102;y+=2)box(252,y,417,2,.6,13,metal)
 cyl(253,100,417,3,4,metal).rotation.z=1.57
 box(252,104,417,9,2,19,steel);box(252,86,417,12,2,17,ink)
 box(241,162,478,36,3,57,metal)
 for(let z=454;z<504;z+=2)box(240,160,z,23,1,.8,ink)
 for(const z of [424,540])cyl(258,163,z,4,2,white)
 // Lounge
 const check=new T.MeshLambertMaterial({map:texture(c=>{
  c.fillStyle='#f5f3ee';c.fillRect(0,0,512,512);c.fillStyle='#29262a'
  for(let i=0;i<32;i++)for(let j=0;j<32;j++)if((i+j)%2)c.fillRect(i*16,j*16,16,16)
 })})

 const rug=new T.MeshLambertMaterial({map:texture(c=>{
  c.fillStyle='#f1eae0';c.fillRect(0,0,512,512)
  for(let j=0;j<512;j+=3){
   c.fillStyle='#745d481c';c.fillRect(0,j,512,1);c.fillRect(j,0,1,512)
  }

 })})
 check.color.set(0xdddddb);check.userData.preview=true
 const cm=.9
 box(465,.6,423,195*cm,1,133*cm,rug).name='rug'
 const width=188*cm,depth=84*cm,height=86*cm
 shadow(465,520,width,depth)
 const sofaStart=house.children.length
 for(const i of [-1,1]){
  const x=465+i*70
  for(const z of [494,548])rod([x+i*2,0,z],[x,16,z],1.7,walnut,3.2)
  box(465+i*(width-13)/2,41,520,13,56,depth,linen,5)
  box(465+i*36,36,511,71,15,57,linen,7)
  box(465+i*36,height-21,540,71,40,15,linen,7).rotation.x=.08
  box(465+i*65,55,510,11,25,49,linen,5)
  for(const offset of [-16,16])cyl(465+i*36+offset,61,532,1.4,1.6,0x75767d).rotation.x=1.57
 }
 box(465,21,520,width,18,depth,linen,6).name='sofa base'
 box(465,46,520+depth/2-7,width-2,2*(height-46),14,linen,6)
 for(const part of house.children.slice(sofaStart))part.name="sofa"
 for(const [x,m] of [[515,0x70704b],[489,check]]){
  const pillow=box(x,61,518,35,35,15,m,7);pillow.rotation.set(.26,.18,.25)
 }
 // Follow the seat, back cushion and rear panel with one pleated surface.
 const drape=new T.CatmullRomCurve3([[17,477],[40,478],[46,483],[46,519],[54,526],[78,532],[81,544],[78,559],[47,562]].map(([y,z])=>new T.Vector3(0,y,z)))
 const knit=fabric(0xeacdb7);knit.side=T.DoubleSide
 const blanket=new T.PlaneGeometry(1,1,36,64),vertices=blanket.attributes.position
 for(let i=0;i<vertices.count;i++){
  const u=vertices.getX(i),v=vertices.getY(i)+.5
  const p=drape.getPoint(v),t=drape.getTangent(v)
  const fold=1.6*Math.sin(u*39+v*5)+.55*Math.sin(u*71)
  vertices.setXYZ(i,427+u*35+4*Math.sin(v*5),p.y+fold*t.z+Math.sin(u*12),p.z-fold*t.y)
 }
 blanket.computeVertexNormals()
 mesh(blanket,knit,0,0,0)
 const tableY=36*cm
 shadow(460,420,72,72)
 for(let i=0;i<3;i++){
  const a=i*2*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a)
  const x=460+23*dx,z=420+23*dz
  rod([460+31*dx,1.1,420+31*dz],[x,29,z],1.1,walnut,2.3)
  box(460+11.5*dx,28.8,420+11.5*dz,24,4,4,walnut).rotation.y=-a
  cyl(x,31,z,1.6,1,steel)
 }
 const clearTop=new T.MeshPhongMaterial({color:0xb8cace,transparent:true,opacity:.21,depthWrite:false,shininess:96})
 cyl(460,tableY-.5,420,40*cm,1,clearTop).name='coffee table'
 mesh(new T.TorusGeometry(35.8,.28,6,64),0x657471,460,tableY-.5,420).rotation.x=Math.PI/2
 for(let i=0;i<3;i++)box(460,tableY+1.1+i*2.2,420,21,2.2,16,i===1?0xd3bbad:white).rotation.y=.12*i
 shadow(448,330,144,50)
 box(448,28,327,132,56,36,walnut)
 for(let x=399;x<500;x+=33)box(x,28,346,32,53,2,0x986347)
 box(448,59,327,58,6,9,ink);box(428,57,339,7,2,12,ink)
 box(448,119,310,98,57,5,ink)
 const tv=new T.TextureLoader().load('photos/21-living-room.jpeg');tv.colorSpace=T.SRGBColorSpace
 tv.repeat.set(.12,.10);tv.offset.set(.31,.465)
 mesh(new T.PlaneGeometry(96,54),new T.MeshBasicMaterial({map:tv}),448,119,313)
 box(448,77,309,1,31,1,ink)
 cyl(448,204,310,9,3,white).rotation.x=1.57
 const art=new T.TextureLoader().load('photos/11-living-room.jpeg')
 art.colorSpace=T.SRGBColorSpace
 art.repeat.set(.13,.26);art.offset.set(.171,.475)
 box(600,139,460,3,105,97,0x604739)
 mesh(new T.PlaneGeometry(95,103),new T.MeshLambertMaterial({map:art}),598,139,460).rotation.y=-Math.PI/2
 const glow=new T.MeshBasicMaterial({color:0xffe6bb})
 // Lamp projects along x, with the shade width along z.
 const lampStart=house.children.length
 const iron=new T.MeshPhongMaterial({color:0x19191c,specular:0x222225})
 box(575,1,510,20,2,29,iron,.5)
 box(581,81,510,1.6,162,1.6,iron)
 box(570,161.2,510,23,1.6,1.6,iron)
 cyl(559.8,158,510,.9,5,iron)
 const flax=fabric(0xdecbb3)
 flax.side=T.DoubleSide
 mesh(new T.CylinderGeometry(16.9,16.9,22,48,1,true),flax,559.8,145,510)
 cyl(559.8,134.5,510,16.85,.4,0xf6eee0)
 for(const y of [134,156])mesh(new T.TorusGeometry(16.9,.2,6,48),0xb6a38c,559.8,y,510).rotation.x=Math.PI/2
 for(const part of house.children.slice(lampStart))part.name='floor lamp'
 box(599,26,485,2,11,7,white);rod([598,25,485],[580,3,510],.6,ink)
 
 function rod(a,b,r,m,top=r){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start)
  const ratio=top/r
  if(!tubes.has(ratio))tubes.set(ratio,new T.CylinderGeometry(ratio,1,1,10))
  const obj=mesh(tubes.get(ratio),m,...start.lerp(end,.5).toArray())
  obj.scale.set(r,axis.length(),r)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  return obj
 }
 function vent(x,y,z,w,h){
  box(x,y,z,w,h,2,steel)
  for(let j=2;j<h-1;j+=2)box(x,y-h/2+j,z-1.1,w-3,.9,.5,0x686561)
 }
 function socket(x,y,z){
  box(x,y,z,7,11,1,white)
  for(const i of [-1,1])for(const j of [-2,2])box(x+i,y+j,z-.6,.5,1.5,.3,ink)
 }
 // Desk looks out from the chair toward the short wall beside the bay.
 box(599,68,660,105,3,44,white)
 box(599,62,660,101,9,42,white,1)
 for(const x of [549,649]){
  for(const z of [640,680])box(x,33,z,3,66,3,white)
  box(x,1.5,660,3,3,42,white)
 }
 vent(598,31,684,43,44)
 box(598,108,684,43,72,2,0xd6d5cb)
 box(598,74,682,43,1,4,steel)
 box(598,152,684,10,9,3,white)
 box(598,153,682,6,4,1,0x526264)
 for(const x of [582,609,613])box(x,140,682,3,3,1,0x487584)
 box(599,71,655,32,2,21,steel,1)
 for(let z=654;z<=662;z+=2)box(599,72,z,27,.4,1.5,ink)
 box(599,81,666,32,19,1.6,ink).rotation.x=.14
 box(599,81,665,30,17,.6,0x54738c).rotation.x=.14
 box(634,70.4,668,14,1.8,12,iron,.7)
 box(634,88,668,2.8,34,2,iron,.6)
 cyl(634,105,668,1.6,3,iron).rotation.z=Math.PI/2
 const led=new T.MeshBasicMaterial({color:0xfff9ec})
 for(const [y,m] of [[105,iron],[104.2,led]]){
  const strip=box(625,y+2,659,3,.8,25.5,m,.3)
  strip.rotation.set(-.16,Math.PI/4,0,'YXZ')
 }
 box(598,109,685,46,75,2,steel)
 box(599,62,638,98,.7,1,0xd9d5cf)
 for(const i of [-1,1])cyl(561+i*3,83,673,2,1,ink)
 cyl(561,77,673,6,4,ink).rotation.x=Math.PI/2
 cyl(561,77,670,5,1,white).rotation.x=Math.PI/2
 rod([561,77,669],[563,80,669],.5,ink)
 box(598,42,617,44,7,41,ink,3)
 box(598,58,599,42,37,7,ink,3).rotation.x=-.14
 cyl(598,23,617,3,36,white)
 for(let i=0;i<5;i++){
  const x=598+23*Math.cos(i*1.257),z=617+23*Math.sin(i*1.257)
  rod([598,14,617],[x,6,z],2,white);cyl(x,3,z,3,4,metal).rotation.x=1.57
 }
 shadow(598,617,56,56)
 // Dining
 function vase(x,y,z,light=false){
  rod([x,y,z],[x,y+(light?21:15),z],6,light?white:ink,4)
  for(let i=0;i<11;i++){
   const u=x+Math.cos(i*2.4)*(5+i*.6),v=z+Math.sin(i*2.4)*7,h=y+34-i%4*3
   rod([x,y+10,z],[u,h,v],.45,0x698256)
   const bloom=mesh(flower,i%3?white:light?0xeab08d:0xc2bad1,u,h,v)
   bloom.scale.set(2,2,2)
   for(let k=0;k<5;k++){
    const a=k*1.257
    mesh(flower,bloom.material,u+2.5*Math.cos(a),h+2*Math.sin(a),v-1).scale.set(1.9,2,1.7)
   }
   rod([u,h-7,v],[u+(i%2?4:-4),h-3,v],2,0x718258,.2)
  }
 }

 shadow(407,688,100,100)
 const marble=new T.MeshPhongMaterial({map:texture(c=>{
  c.fillStyle='#faf9f6';c.fillRect(0,0,512,512)
  for(let j=0;j<80;j++){
   c.strokeStyle='#7c858911';c.beginPath();c.moveTo(j*11-200,0)
   c.bezierCurveTo(j*11,180,j*10-160,250,j*10+80,512);c.stroke()
  }
 })})
 cyl(407,1.5,688,25,3,white)
 rod([407,2,688],[407,16,688],15,white,4)
 rod([407,16,688],[407,67,688],4,white,7)
 cyl(407,66,688,107*cm/2,3,marble).name='dining table'
 vase(407,67.5,688)
 for(const s of [-1,1]){
  const x=407+s*57
  shadow(x,688,48,48)
  box(x,41,688,43,8,46,0xa39b9b,4)
  for(const i of [-1,1])for(const j of [-1,1])
   rod([x+i*20,0,688+j*22],[x+i*14, i===s?58:42,688+j*18],.85,brass,1.5)
  const curve=new T.CatmullRomCurve3(Array.from({length:17},(_,i)=>{
   const a=(i-8)*.214
   return new T.Vector3(s*21*Math.cos(a),0,23*Math.sin(a))
  }))
  const velvet=fabric(0xb0a6a4)
  const rail=mesh(new T.TubeGeometry(curve,40,3.6,16,false),velvet,x,57.9,688)
  rail.scale.y=1.65
  for(const end of [0,1]){
   const p=curve.getPoint(end)
   mesh(new T.SphereGeometry(3.6,16,10),velvet,x+p.x,57.9,688+p.z).scale.y=1.65
  }
 }
 const brushed=new T.MeshPhongMaterial({specular:0x999999,shininess:55,map:texture(c=>{
  const g=c.createLinearGradient(0,0,512,0)
  for(const [t,v] of [[0,'#656970'],[.22,'#e9edf2'],[.53,'#9ea2aa'],[.78,'#e4dcd7'],[1,'#626472']])g.addColorStop(t,v)
  c.fillStyle=g;c.fillRect(0,0,512,512)
 })})
 shadow(318,712,35,27)
 box(318,30,712,32,57,24,brushed,5)
 box(318,58,712,32,1,24,ink)
 box(318,60,712,32.5,4,25,brushed,2)
 box(318,3,712,32,6,24,ink,2);box(318,4,697,17,2,6,steel,1)
 cyl(475,45,743,8,16,white)
 for(let i=-3;i<=3;i++)rod([475+i,49,743],[475+i*3,88-Math.abs(i)*5,743+i],2.5,i%2?0x677a30:0xabb345,.2)
 socket(407,23,746)
 // Continuous faceted soffit follows the three bay panes.
 const profile=[[274,647],[341,703],[474,703],[544,637],[544,617],[659,617],[659,690],[540,690],[540,704],[492,752],[326,752],[274,704]]
 const soffit=new T.Shape(profile.map(([x,z])=>new T.Vector2(x,-z)))
 mesh(new T.ExtrudeGeometry(soffit,{depth:39,bevelEnabled:false}),white,0,203,0,roof).rotation.x=-Math.PI/2
 box(634,225,572,54,34,95,white,0,roof)
 box(606,224,577,2,14,40,white,0,roof)
 for(let y=219;y<230;y+=2)box(604,y,577,1,.9,37,metal,0,roof)
 const crystal=new T.MeshPhongMaterial({color:0xe2e5eb,specular:0xffffff,shininess:30,flatShading:true})
 const bead=new T.OctahedronGeometry(1)
 box(407,220,702,79,10,2,steel,0,roof)
 for(let i=-15;i<=15;i++){
  const z=694+i*i*.029
  box(407+i*2.45,226,z,2.6,1,2,steel,0,roof)
  for(let j=0;j<5;j++)mesh(bead,(i+j)%7?crystal:glow,407+i*2.45,224-j*2.5,z,roof).scale.set(1.25,1.6,1.35)
 }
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
 // A softly crowned centre and thinner sewn edges on the pillows.
 const cotton=0xffffff,sand=fabric(0xc1a78d)
 function pillow(x,y,z,w,h,d,mat,tilt){
  const g=new T.BoxGeometry(1,1,1,20,14,6),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)*2,v=p.getY(i)*2,t=p.getZ(i)*2
   const loft=Math.sqrt(Math.max(0,(1-u*u)*(1-v*v)))
   p.setXYZ(i,u*w*.5*(1-.035*v*v),v*h*.5*(1-.035*u*u)+.6*Math.sin(6*u)*v,
    t*d*.5*(.16+.84*loft)+.7*Math.sin(5*v)*u*u)
  }
  g.computeVertexNormals()
  const cushion=mesh(g,mat,x,y,z)
  cushion.rotation.x=tilt
  return cushion
 }
 const denim=fabric(0x526e85)
 shadow(814,508,147,185)
 box(814,22,508,147,24,185,denim,8)
 box(814,55,416,147,106,14,denim,7)
 for(const sign of [-1,1])box(814+sign*66,66,421,16,84,14,denim,7)
 box(814,41,506,139,24,174,cotton,10)
 box(814,47,532,141,28,126,cotton,12)
 box(814,60.45,484,139,2,19,0xf5f6fa,1)
 box(814,61.25,494,136,.35,.6,0xe2e4e9,.5)
 for(const sign of [-1,1]){
  pillow(814+sign*30,82,436,60,48,20,cotton,-.2)
  pillow(814+sign*32,74,452,64,39,18,0xf9faff,-.24)
  pillow(814+sign*29,72,466,44,29,14,sand,-.21)
 }
 const veneer=new T.MeshPhongMaterial({shininess:20,map:texture(c=>{
  c.fillStyle='#6f381d';c.fillRect(0,0,512,512)
  for(let i=0;i<1200;i++){
   c.fillStyle=i%2?'#f9b17413':'#32120418'
   const x=random()*512,y=random()*512
   for(let j=0;j<160;j+=8)c.fillRect((x+j)%512,y+3*Math.sin((x+j)*.02+y*.04),9,1)
  }
 })})
 function nightstand(x,z,flowers){
  shadow(x,z,48,43)
  const start=house.children.length
  // Estimated from the drawer-to-leg proportions in the bedside closeup.
  const w=45*cm,d=40*cm,h=54*cm
  box(x,h-.8,z,w,1.6,d,0x874924,.25)
  box(x,21.4,z,w,1.6,d,veneer,.25)
  box(x,34.6,z-1.4,w-2,25,d-2.8,0x29150e)
  for(const sign of [-1,1]){
   box(x+sign*(w/2-.85),34.6,z,1.6,25,d,veneer)
   for(const side of [-1,1]){
    const a=x+sign*15,b=z+side*14
    rod([a,5.8,b],[x+sign*13,21,z+side*12],1.38,veneer,2)
    rod([a+sign*.7,0,b+side*.7],[a,6,b],1.1,brass,1.4)
   }
  }
  for(const y of [28.45,40.75]){
   box(x,y,z+16.6,w-4.4,11.3,2,veneer,.35)
   box(x,y+3.65,z+18.6,12,1.9,2.6,0xc57d43,.25).rotation.x=.24
  }
  for(const part of house.children.slice(start))if(part.position.z<=z+d/2)part.name='stand '+x
  if(!flowers)return
  vase(x,h,z,true)
  cyl(x,h+.6,z,6.3,1.2,brass)
  for(let j=0;j<24;j++){
   const a=j*Math.PI/12
   rod([x+5.9*Math.cos(a),h+1,z+5.9*Math.sin(a)],[x+5.2*Math.cos(a+.65),h+21,z+5.2*Math.sin(a+.65)],.65,white)
  }
 }
 nightstand(713,430,true)
 // Match the pair in the listing's bedroom photography.
 if(reference)nightstand(915,430,true)
 else nightstand(509,370,false)
 for(const x of [751,877])for(const z of [430,588])cyl(x,6,z,1.7,12,steel)
 box(815,229,419,290,26,31,white,0,roof)
 box(729,94,407,8,10,2,white)
 for(let i=0;i<3;i++){
  box(814,63.5+i*5,563,40-i*3,5,28,white,2.4)
  box(814,63+i*5,577,35-i*3,.5,.5,0xdad8d6)
  const x=890+i*10,z=640-i*10
  cyl(x,41,z,5,10,i?0xc4ad95:0xb45f33);cyl(x,49,z,3,9,0x59683b)
 }
 for(const s of [-1,1]){
  cyl(814+s*9,80,563,6,16,white).rotation.x=1.57
  mesh(new T.ConeGeometry(7,14,12),white,814+s*9,89,565).rotation.z=-s*.4
 }
 box(678,80,649,30,3,42,ink)
 cyl(681,87,649,10,11,white)
 cyl(681,83,649,10.2,1,metal)
 cyl(681,93,649,8,1.5,white)
 cyl(681,94,649,2,.6,metal);box(667,97,629,2,11,9,white)
 box(669,22,649,2,10,12,white)
 rod([678,79,649],[669,22,649],.6,white)

 for(const z of [405,519])box(670,105,z,3,210,2,steel)
 box(670,211,462,3,5,115,steel)
 // The open sofa bed extends toward the TV console.
 const folded=reference===21||reference===11,olive=0x83856b
 box(697,47,310,28,70,163,olive,10)
 box(folded?665:619,23,310,folded?86:171,45,163,folded?olive:white,10)
 for(const s of [-1,1]){
  box(674,60,310+s*72,69,34,20,olive,9)
  if(folded)box(679,64,310+s*30,17,38,57,check,8).rotation.z=-.2
  else{
   const cushion=pillow(673,64,310+s*29,58,38,19,cotton,-.2)
   cushion.rotation.set(-.2,-Math.PI/2,0,'YXZ')
  }
 }
 if(!folded){
  box(595,44,310,125,10,162,cotton,5)
  box(651,49,310,14,2,140,0xf7f8fb,1)
 }
 box(563,101,222,82,200,4,white)
 barriers.push([520,222,610,222])
 box(535,92,226,12,2,5,metal)
 // Thin trim, switches and recessed fittings
 for(const [x,z] of [[375,194],[661,566]]){
  for(const i of [-1,1])box(x,101,z+i*37,13,202,3,0xece9e3)
  box(x,201,z,13,4,78,0xece9e3)
 }
 for(const [x,z] of [[310,159],[311,249],[568,316],[390,465],[626,561]]){
  const trim=cyl(x,240,z,5,2,white);roof.add(trim)
  const center=cyl(x,238.8,z,3,1,steel);roof.add(center)
 }
 box(654,25,658,2,11,7,white)
 box(654,25,631,2,11,7,white)
 rod([654,25,631],[654,3,634],.6,ink)
 rod([654,3,634],[626,2,673],.6,ink)
 // Steel caps on the bedroom door handles
 for(const z of [527,605])box(689,93,z-3,10,1.5,3,steel)
 // Skyline, with shorter blocks on the green side of the building.
 function cityMap(night){
  return texture(c=>{
   c.fillStyle=night?'#172238':'#b9c9d4';c.fillRect(0,0,512,512)
   for(let x=0;x<512;x+=24)for(let y=0;y<512;y+=12){
    const reflection=Math.sin(x*.024+y*.006)*.5+.5
    c.fillStyle=night?(random()<.19?'#ffdc99':'#20334e'):
     ['#567693','#7798b2','#9ebbd1','#bed5e2'][Math.floor(reflection*2.9+random())]
    c.fillRect(x,y,22,10)
   }
  })
 }
 const sky=new T.MeshBasicMaterial({side:T.BackSide,fog:false,map:texture(c=>{
  const gradient=c.createLinearGradient(0,0,0,512)
  gradient.addColorStop(0,'#437cca')
  gradient.addColorStop(.34,'#93c6ee')
  gradient.addColorStop(.49,'#f4fbff')
  gradient.addColorStop(1,'#a6bac7')
  c.fillStyle=gradient;c.fillRect(0,0,512,512)
 })})
 mesh(new T.SphereGeometry(41000,32,24),sky,0,0,0,outside)
 const day=cityMap(false),night=cityMap(true)
 const facade=new T.MeshPhongMaterial({map:day,specular:0x577693,shininess:10})
 const dummy=new T.Object3D()
 function instances(g,mat,items){
  const group=new T.InstancedMesh(g,mat,items.length)
  items.forEach(([x,y,z,w,h,d,color,angle=0],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=angle
   dummy.updateMatrix();group.setMatrixAt(i,dummy.matrix);group.setColorAt(i,new T.Color(color))
  })
  outside.add(group)
 }
 const towers=[],roofs=[],trees=[],blocks=[]
 function tower(x,z,w,d,top,color,angle=0){
  towers.push([x,(top-9100)/2,z,w,9100+top,d,color,angle])
  roofs.push([x,top+12,z,w+12,24,d+12,0xa9b8c4,angle])
  roofs.push([x,top+90,z,w*.57,160,d*.55,0x899eae,angle])
 }
 for(let i=0;i<250;i++){
  const a=i*2.4,r=7100+random()*23000
  const top=-7200+random()*(Math.sin(a)>.47?5850:7800)
  tower(600+Math.sin(a)*r,400+Math.cos(a)*r,600+random()*1050,650+random()*900,top,
   [0xc6d8e9,0xfafaff,0xacc4da,0xd8cfc2][i%4],random()*.45)
 }
 tower(3940,10600,1560,1750,2350,0xe5f7ff,.17)
 tower(1870,12400,1030,1300,1370,0xc1defa)
 tower(-1420,9920,1520,1200,1720,0x82aacf)
 tower(-3850,13600,1850,1800,650,0xbfcad4)
 tower(-6820,10900,1460,1750,1690,0xd3d9d4,.23)
 for(let i=0;i<7;i++)roofs.push([-1420,1690-i*225,9920,1550,39,1220,0xa2adb7])
 instances(cube,facade,towers)
 instances(cube,new T.MeshLambertMaterial(),roofs)
 for(let i=0;i<850;i++){
  const a=i*2.4,r=18000+random()*9900
  trees.push([600+Math.sin(a)*r,-1950+random()*470,400+Math.cos(a)*r,
    400+random()*480,410+random()*250,630,[0x698346,0x809e5a,0x526e41,0x96aa61][i%4]])
 }
 // Continuous canopy below the skyline and a belt of smaller city blocks.
 mesh(new T.CylinderGeometry(28500,28500,7500,80,1,true),
  new T.MeshLambertMaterial({color:0x627b50,side:T.DoubleSide}),600,-5450,400,outside)
 for(let i=0;i<320;i++){
  const a=i*2.4,r=5100+random()*15700,h=1800+random()*4100
  blocks.push([600+Math.sin(a)*r,h/2-9100,400+Math.cos(a)*r,650+random()*1200,h,1050,
    [0xc3bbad,0xf2d8bc,0xdedee2][i%3]])
 }
 instances(cube,facade,blocks)
 instances(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),trees)
 // Lattice tower crane on the unfinished blue tower.
 function girder(x,y,u,v,r=10){
  outside.add(rod([x,y,9920],[u,v,9920],r,0xaa8056))
 }
 for(const x of [-1480,-1390])girder(x,1780,x,2810,13)
 for(let y=1800;y<2700;y+=100)girder(-1480,y,-1390,y+100)
 girder(-2130,2580,270,2580,17);girder(-2130,2640,270,2640,10)
 girder(-2130,2640,-1435,2810);girder(-1435,2810,58,2640)
 girder(55,2580,55,1890,5)
 box(-1990,2520,9920,245,110,105,metal,0,outside)
 box(0,-9099,0,80000,10,80000,0x536479,0,outside)
 // Batch repeated opaque pieces. Mirror surfaces stay independent for probe captures.
 if(renderer)for(const parent of [house,roof]){
  const batches=new Map()
  for(const child of parent.children){
   if(child.material.transparent||child===bathMirror||panels.includes(child))continue
   const key=child.geometry.uuid+child.material.uuid
   if(!batches.has(key))batches.set(key,[])
   batches.get(key).push(child)
  }
  for(const group of batches.values()){
   if(group.length<3)continue
   const batch=new T.InstancedMesh(group[0].geometry,group[0].material,group.length)
   group.forEach((item,i)=>{item.updateMatrix();batch.setMatrixAt(i,item.matrix);parent.remove(item)})
   parent.add(batch)
  }
 }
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
  facade.map=n?night:day
  facade.emissiveMap=facade.map
  facade.emissive.set(n?0xb6a98c:0x25282c)
  facade.color.set(s?0xffb697:0xffffff)
  ambient.intensity=n?.36:s?1.28:2.26
  sun.position.set(s?-4:2,s?1:5,4);sun.color.set(s?0xffaa64:0xfff7eb)
  sun.intensity=n?.11:s?1.85:1.17
  flax.emissive.set(n?0x9c6938:s?0x583b20:0x17130d)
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
