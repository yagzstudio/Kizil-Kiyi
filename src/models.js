'use strict';
const black=0x141922,rubber=0x17191e,steel=0xbcc0bb,ivory=0xffe8ce,glass=0x192e40
const fleet=[
 {name:'Volkan GT',max:58,power:16,turn:1.75},
 {name:'Poyraz S',max:49,power:12,turn:2.1},
 {name:'Toros 4×4',max:43,power:10,turn:1.6},
 {name:'Şahin 94',max:53,power:15,turn:2}
]
const palette=[0xec3022,0x298e9d,0xf9b02f,0xe8dfd2,0x222838,0x4855bc,0x922c53]
// Cross sections are defined from the nose to the tail.
function loft(sections){
 const g=new T.BufferGeometry(),v=[]
 const loops=sections.map(([z,y,w,t,k=w])=>[[-w,y,z],[w,y,z],[k,t,z],[-k,t,z]])
 function quad(a,b,c,d){v.push(...a,...b,...c,...a,...c,...d)}
 for(let i=1;i<loops.length;i++)for(let j=0;j<4;j++){
  let k=(j+1)%4,a=loops[i-1],b=loops[i];quad(a[j],a[k],b[k],b[j])
 }
 quad(...loops[0].slice().reverse());quad(...loops[loops.length-1])
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2));g.computeVertexNormals();return g
}
const wheelTemplate=new T.Group()
{
 let b=new Batch(wheelTemplate)
 b.tube(rubber,0,0,0,.364,.28,0,0,pi/2,solid,24)
 b.tube(0x33333a,0,0,0,.263,.296,0,0,pi/2,solid,24)
 for(let s of [-1,1]){
  b.shape(new T.TorusGeometry(.238,.021,6,24),steel,.15*s,0,0,1,1,1,0,pi/2,0,paint)
  for(let i=0;i<6;i++)b.box(0xbbbdbe,s*.157,0,0,.018,.44,.033,i*pi/6,0,0,paint)
 }
 b.tube(0x46484d,0,0,0,.083,.34,0,0,pi/2,paint)
 b.finish()
}
function autoModel(car){
 let type=car.type,suv=type===2,sport=type===0,c=car.color,root=car.root,body=car.body=group(root),b=new Batch(body)
 let y=suv?1.22:sport?.88:1.02,roof=suv?1.91:sport?1.31:1.53,front=suv?-.73:-.55,end=suv?1.91:sport?.58:.94,rear=suv?2.08:1.66
 b.shape(loft([[-2.33,.29,.91,y-.26,.94],[-2.08,.22,1,y-.16,1.015],[-1.25,.23,1.01,y,.99],[.7,.21,1.02,y,.99],[1.62,.23,1.04,y+.018,1.01],[2.27,.31,.96,y-.03,.99]]),c,0,0,0,1,1,1,0,0,0,paint)
 b.box(black,0,.265,0,1.93,.16,4.36)
 b.shape(loft([[-1.31,y-.04,.93,y,.93],[front,y-.04,.94,roof,.744],[end,y-.04,.94,roof,.744],[rear,y-.04,.93,y,.93]]),glass,0,0,0,1,1,1,0,0,0,paint)
 b.box(c,0,roof+.009,(end+front)*.5,1.535,.068,end-front+.085,0,0,0,paint)
 for(let s of [-1,1]){
  for(let [a,k] of [[-1.31,front],[rear,end],[.39,.36]]){
   b.beam(a===.39?black:c,vec(s*.95,y-.016,a),vec(s*.751,roof,k),a===rear?.086:.043,paint)
  }
  b.box(black,s*1.02,y-.21,.55,.04,.045,.28)
  b.box(c,s*1.07,y+.044,-.86,.28,.119,.17,0,s*.22,0,paint)
  b.box(steel,s*1.08,y+.044,-.77,.188,.076,.022)
  b.box(black,s*1.03,.3,0,.064,.13,2.05)
  b.box(black,s*1.022,.54,0,.019,.026,2.04)
  for(let k of [-1,1]){
   b.tube(black,s*.896,.397,k*1.465,.422,.292,0,0,pi/2,solid,24)
   const pivot=group(root,s*.964,.385,k*1.465),wheel=wheelTemplate.clone()
   pivot.add(wheel);car.wheels.push({pivot,wheel,side:s,end:k,flat:false})
  }
  b.box(black,.666*s,y-.21,-2.297,.57,.185,.105)
  b.box(0xfff2bf,.666*s,y-.204,-2.354,.5,.12,.012,0,0,0,lit)
  b.box(0xff8621,.904*s,y-.205,-2.364,.073,.12,.02,0,0,0,lit)
  b.box(0x171923,.632*s,y-.197,2.266,.72,.259,.05)
  for(let i=0;i<3;i++)b.box(0xff2512,.631*s,y-.125-i*.066,2.298,.67,.044,.019,0,0,0,lit)
  b.tube(steel,.711*s,.241,2.214,.08,.21,pi/2)
  b.tube(black,.711*s,.241,2.218,.068,.216,pi/2)
  if(suv)b.box(black,s*.664,roof+.075,.55,.072,.098,2.34)
 }
 b.box(black,0,.379,-2.334,.77,.126,.053)
 b.box(black,0,.376,2.26,1.976,.1,.095)
 b.box(black,0,.568,2.295,.51,.165,.035)
 sign(b,'34 KIYI 94',0,.568,2.315,.485,.143,0,'#e0dbcd','#0b1427')
 for(let j=0;j<4;j++)b.box(0x242631,0,.363+j*.013,2.303,1.822,.007,.02)
 if(!suv)for(let j=-1;j<=1;j++)b.box(steel,j*.041,y-.099,2.31,.028,.047,.01,0,0,-.31,paint)
 if(sport){
  for(let i=0;i<8;i++)b.box(black,0,roof-.048*i-.022,end+.129*i+.13,1.59+.028*i,.049,.13,.2)
  b.box(c,0,y+.075,2.11,2.03,.075,.23,0,0,0,paint)
  for(let s of [-1,1])b.box(black,s*.71,y,2.101,.053,.121,.115)
 }
 if(type===3){
  b.box(black,0,roof+.099,0,1.261,.09,.28)
  for(let s of [-1,1]){
   b.box(s<0?0x136eff:0xff3125,s*.41,roof+.18,0,.38,.125,.23,0,0,0,lit)
   car.sirens.push(glow(body,s<0?0x136eff:0xff3125,s*.41,roof+.245,0,2,1))
   b.box(0xf6f6f5,s*1.024,.712,0,.025,.446,1.87)
   sign(b,'POLİS',s*1.044,.706,0,1.51,.37,s*pi/2,'#eaeae8','#183545')
  }
 }
 b.finish()
 contact(root,3.6,6.9,.13)
 car.tail=glow(body,0xff3411,0,y-.169,2.38,3.15,.615,.25)
}
function planeModel(car){
 let root=car.root,body=car.body=group(root),b=new Batch(body),c=car.color
 b.shape(loft([[-3.52,1.13,.41,1.95,.43],[-2.61,.9,.65,2.14,.6],[-1.8,.79,.73,2.22,.69],[.6,.8,.72,2.26,.66],[4.94,1.42,.19,1.96,.13]]),ivory,0,0,0,1,1,1,0,0,0,paint)
 b.shape(loft([[-2.1,2.13,.62,2.22,.6],[-1.14,2.13,.68,2.961,.502],[.45,2.16,.65,2.94,.56],[1.6,2.13,.5,2.19,.49]]),glass,0,0,0,1,1,1,0,0,0,paint)
 b.box(ivory,0,2.99,-.32,1.21,.104,1.762)
 b.box(c,0,2.7,4.1,.135,2.24,1.28,-.42)
 b.box(ivory,0,1.99,3.94,4.42,.14,1.225)
 for(let s of [-1,1]){
  b.box(c,s*.701,1.77,-.67,.056,.27,3.94)
  b.box(ivory,s*3.4,1.44,-.23,6.9,.22,1.86,0,s*-.057,s*.068)
  b.box(c,s*6.41,1.65,-.058,.88,.235,1.86,0,s*-.057,s*.068)
  b.box(c,s*1.94,2,3.94,.56,.153,1.23)
  b.ball(s<0?0xff351c:0x34ffa3,s*6.92,1.72,.23,.09,.09,.09,0,0,0,lit)
  b.beam(0x474f53,vec(s*1.29,.33,.45),vec(s*.53,1.28,0),.086)
  b.tube(black,s*1.29,.351,.45,.32,.245,0,0,pi/2)
 }
 b.tube(black,0,.351,-2.59,.299,.22,0,0,pi/2)
 b.tube(steel,0,.815,-2.59,.053,.84)
 b.tube(c,0,1.52,-3.58,.4,.29,pi/2)
 car.prop=group(body,0,1.52,-3.83)
 new Batch(car.prop).ball(black,0,0,0,.16,1.43,.076).ball(steel,0,0,0,.26,.26,.24).finish()
 b.finish();car.shadow=contact(root,10,8,.135)
}
function vehicle(x,z,yaw,type=0,col=palette[0],ai=false){
 let v={root:group(scene,x,0,z),type,color:col,yaw,speed:0,steer:0,slide:0,hp:100,plane:type===4,wheels:[],sirens:[],pitch:0,bank:0,ai,wait:0}
 v.p=v.root.position;v.root.rotation.y=yaw
 if(v.plane)planeModel(v);else autoModel(v)
 return v
}
// 1.glb varsa ana karakterde onu kullan; yoksa veya yüklenemezse kodla yapılan karakter kalır.
const HERO_GLB='src/1.glb',HERO_HEIGHT=1.75
function loadHeroModel(o){
 const Loader=window.GLTFLoader||T.GLTFLoader
 if(!Loader){console.warn('GLTFLoader yok, varsayılan karakter kullanılıyor');return}
 const loader=new Loader()
 const failed=e=>console.warn(HERO_GLB+' yüklenemedi, varsayılan karakter kullanılıyor',e)
 const loaded=gltf=>{
  const model=gltf.scene,box=new T.Box3().setFromObject(model),h=box.max.y-box.min.y
  if(!(h>0))return
  if(!gltf.animations.length&&model.children.some(m=>m.name==='Portre')){
   const rig=portraitRig(o,model,h)
   o.hips.visible=false
   rig.grip.add(o.gun);o.gun.position.set(0,0,0)
   o.root.add(rig.holder);o.glb=rig
   return
  }
  const k=HERO_HEIGHT/h,center=box.getCenter(new T.Vector3())
  model.scale.multiplyScalar(k)
  model.position.sub(center.multiplyScalar(k))
  model.position.y+=HERO_HEIGHT/2
  model.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.frustumCulled=false}})
  // Eski gövdeyi gizle, silahlar görünmeye devam etsin.
  const keep=new Set();o.gun.traverse(m=>keep.add(m))
  o.hips.traverse(m=>{if(m.isMesh&&!keep.has(m))m.visible=false})
  const holder=new T.Group()
  holder.rotation.y=Math.PI // model ters bakıyorsa bunu 0 yap
  holder.add(model);o.root.add(holder)
  const glb={holder,actions:{},current:null,mixer:null}
  if(gltf.animations.length){
   glb.mixer=new T.AnimationMixer(model)
   const find=r=>{const c=gltf.animations.find(a=>r.test(a.name));return c&&glb.mixer.clipAction(c)}
   const first=glb.mixer.clipAction(gltf.animations[0])
   const idle=find(/idle|stand/i),walk=find(/walk/i),run=find(/run|sprint/i)
   glb.actions={idle,walk:walk||run||first,run:run||walk||first}
  }
  // Animasyonlu 1.glb: silahı sağ ele bağla, pozlanacak kemikleri sakla.
  if(model.getObjectByName('elbow_R')){
   const bone=n=>model.getObjectByName(n)
   const grip=group(bone('elbow_R'),-.081,-.224,.048)
   grip.rotation.y=Math.PI;grip.scale.setScalar(1/k)
   grip.add(o.gun);o.gun.position.set(0,0,0)
   glb.rig={hips:bone('hips'),chest:bone('chest'),saved:[],
    limbs:['L','R'].map(n=>({thigh:bone('thigh_'+n),knee:bone('knee_'+n),foot:bone('foot_'+n),arm:bone('arm_'+n),elbow:bone('elbow_'+n)}))}
  }
  o.glb=glb
 }
 try{
  if(window.heroData){
   const raw=atob(window.heroData),bytes=new Uint8Array(raw.length)
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
   loader.parse(bytes.buffer,'',loaded,failed)
  }else if(location.protocol!=='file:')loader.load(HERO_GLB,loaded,undefined,failed)
  else failed('oyun file:// ile açılmış, yerel sunucu gerekli')
 }catch(e){failed(e)}
}
// Oyun yönü (-Z) ile model yönü (+Z) arasında dönüş çevirisi; iki yönde de aynı.
function flipQ(q){q.x=-q.x;q.z=-q.z;return q}
// Klibin üzerine nişan, yumruk ve zıplama pozlarını yazar.
function overlayGlb(o,weapon,punch,side){
 const r=o.glb.rig,air=o.hero&&jumpV!==0
 const set=(bone,x,y=0,z=0,order='XYZ')=>{
  r.saved.push([bone,bone.quaternion.clone()])
  flipQ(bone.quaternion.setFromEuler(new T.Euler(x,y,z,order)))
 }
 const lean=o.hips.rotation.x
 if(weapon||punch>0)set(r.chest,lean,o.torso.rotation.y*.62)
 r.limbs.forEach((l,j)=>{
  const d=j?1:-1,hold=weapon&&(j||weapon>1)
  if(air){
   set(l.thigh,o.legs[j].rotation.x*.9)
   set(l.knee,o.knees[j].rotation.x*.95)
   set(l.foot,-.24)
  }
  if(hold){
   const aim=o.arms[j].rotation.x-1.53,bend=j&&weapon>1?1.22:.22
   set(l.arm,1.45+aim-lean-bend*.5,j?.16:-.46,-d*.34,'YXZ')
   set(l.elbow,bend)
   if(j){
    const q=flipQ(r.hips.quaternion.clone())
    for(const b of [r.chest,l.arm,l.elbow])q.multiply(flipQ(b.quaternion.clone()))
    o.gun.parent.quaternion.set(0,1,0,0) // tutma noktası: oyun yönü
    o.gun.quaternion.copy(q.invert()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2+aim))
   }
  }else if(air||(punch>0&&j===side)){
   set(l.arm,o.arms[j].rotation.x,0,-d*.16)
   set(l.elbow,o.elbows[j].rotation.x)
  }
 })
}
function poseGlb(o,dt,speed,weapon=0,punch=0,side=0){
 const g=o.glb,down=o.down||0
 g.holder.rotation.x=down*1.52
 g.holder.position.y=down*.15
 if(!g.mixer)return
 const v=Math.abs(speed),moving=v>.2,fast=v>(g.rig?2.4:3.5)
 const next=(!moving?g.actions.idle:fast?g.actions.run:g.actions.walk)||null
 // Adım hızını karakter hızına uydur (klipler: yürüme 1.3, koşma 3.4 m/sn).
 if(g.rig&&next)next.timeScale=moving?T.MathUtils.clamp(v/(fast?3.4:1.3),.5,2.2):1
 if(next!==g.current){
  if(g.current)g.current.fadeOut(.2)
  if(next)next.reset().fadeIn(.2).play()
  g.current=next
 }
 if(g.rig){for(const [b,q] of g.rig.saved)b.quaternion.copy(q);g.rig.saved.length=0}
 g.mixer.update(dt)
 if(g.rig)overlayGlb(o,weapon,punch,side)
}
function person(x,z,hero=false){
 let root=group(scene,x,.079,z),hips=group(root,0,.934,0),torso=group(hips),skin=hero?0xbe8157:pick([0x9c6045,0xd49b74,0x73452f,0xe6b386]),hair=hero?0x251c1c:pick([0x532e24,0x201919,0x2e2120,0xb79054])
 let shirt=hero?ivory:pick([0x53699b,0xb13e3f,0xe9a14c,0x427366,0xc7c0b4,0x203e55]),pants=hero?0x252636:pick([0x303241,0x3f5567,0x493e3c,0xb49b82])
 let trim=hero?0x213044:shirt,b=new Batch(torso)
 b.tube(shirt,0,.305,0,.219,.546,0,0,0,solid,12,1.22)
 b.tube(pants,0,.012,0,.207,.117,0,0,0,solid,12)
 b.tube(trim,0,.08,0,.229,.078,0,0,0,solid,12)
 b.ball(trim,0,.558,0,.311,.126,.234)
 b.tube(skin,0,.69,0,.095,.17)
 b.tube(trim,0,.648,0,.159,.071)
 if(hero){
  b.box(0xcd3d27,0,.48,.246,.321,.036,.015)
  for(let j=0;j<3;j++)b.box(0xbe3824,0,.38-j*.046,.246-j*.004,.128+j*.04,.027,.03)
  b.box(black,0,.31,-.239,.016,.396,.032)
 }
 b.finish();torso.scale.z=.78
 let head=group(hips,0,.839,-.015);b=new Batch(head)
 b.ball(skin,0,0,0,.146,.186,.158)
 b.ball(skin,0,-.075,-.045,.125,.125,.119)
 b.ball(hair,0,.081,.022,.16,.151,.172)
 b.ball(hair,0,.023,.08,.147,.154,.112)
 b.ball(skin,0,-.035,-.162,.026,.039,.028)
 for(let s of [-1,1]){
  b.ball(skin,s*.134,-.027,.01,.027,.044,.026)
  b.box(black,s*.059,.008,-.147,.034,.018,.011)
  if(hero){
   b.box(black,s*.065,.004,-.153,.105,.061,.034)
   b.box(black,s*.132,.014,-.064,.019,.021,.168)
  }
 }
 if(hero){
  b.box(black,0,.009,-.167,.04,.013,.015)
  for(let j=0;j<7;j++)b.ball(hair,rand(-.09,.09),.166,rand(-.06,.08),.067,.071,.099)
 }
 b.finish()
 const legs=[],arms=[],knees=[],elbows=[]
 for(let s of [-1,1]){
  let leg=group(hips,s*.122,0,0),knee=group(leg,0,-.435,0)
  legs.push(leg);knees.push(knee)
  new Batch(leg).tube(pants,0,-.198,0,.101,.484,0,0,0,solid,9,1.25).ball(pants,0,-.425,0,.103,.113,.108).finish()
  new Batch(knee).tube(pants,0,-.19,.013,.079,.411,0,0,0,solid,9,1.28).ball(black,0,-.415,-.057,.101,.079,.174).box(ivory,0,-.469,-.052,.194,.051,.312).finish()
  let arm=group(hips,s*.296,.541,0),elbow=group(arm,0,-.305,0)
  arms.push(arm);elbows.push(elbow)
  b=new Batch(arm).ball(trim,0,0,0,.115,.12,.124).tube(shirt,0,-.166,0,.09,.295,0,0,0,solid,9,1.27)
  if(hero)b.box(0xd53e29,s*.102,-.138,0,.018,.315,.058,0,0,-s*.09)
  b.finish()
  b=new Batch(elbow).ball(shirt,0,0,0,.094,.094,.094).tube(hero?shirt:skin,0,-.141,0,.065,.285,0,0,0,solid,9,1.38)
  if(hero)b.box(0xd53e29,s*.079,-.124,0,.014,.246,.049,0,0,-s*.08).tube(trim,0,-.267,0,.073,.065)
  b.ball(skin,0,-.349,-.012,.068,.094,.076).finish()
 }
 let gun=group(elbows[1],0,-.35,0),long=group(gun)
 if(hero){
  new Batch(gun).box(black,0,-.061,-.055,.078,.31,.093).box(black,0,0,.04,.07,.074,.152).finish()
  new Batch(long).tube(black,0,-.38,-.055,.03,.48).box(0x554839,0,-.269,-.047,.109,.29,.119).box(black,0,-.12,.075,.075,.08,.187).finish()
 }
 let shadow=contact(root,1.25,1.08,.054)
 const o={down:0,glb:null,root,shadow,hips,head,torso,legs,knees,arms,elbows,gun,long,p:root.position,yaw:0,phase:0,hit:0,hp:100,panic:0,angry:0,wait:0,hero}
 if(hero)loadHeroModel(o)
 return o
}
function pose(o,dt,speed,weapon=0,punch=0,side=0,aim=0){
 let run=clamp(speed/6,0,1),move=min(1,speed*.44)
 o.phase+=dt*(4.6+run*8.5)*move
 let step=sin(o.phase)*move
 o.root.rotation.y=o.yaw
 o.hips.position.y=.934+abs(step)*.062+sin(time*2.3)*.006-.79*o.down
 o.hips.rotation.x=-run*.16+o.hit*.5+o.down*1.52
 o.torso.rotation.y=step*.132+(side?1:-1)*punch*.43
 o.head.rotation.y=sin(time*.85)*.13*(1-move)
 for(let j=0;j<2;j++){
  let d=j?1:-1,walk=step*d
  o.legs[j].rotation.x=walk*(.46+run*.49)+.17*move
  o.knees[j].rotation.x=-move*(.19+max(0,-cos(o.phase)*d)*(.44+run*.79))
  let reach=punch>0&&(j===side),hold=weapon&&(j||weapon>1)
  o.arms[j].rotation.z=d*.116
  o.arms[j].rotation.x=hold?1.53+aim:reach?.08+1.61*punch:-walk*.61-.09
  o.elbows[j].rotation.x=hold?.18:reach?1.42*(1-punch):.23+run*.67
  if(hold&&!j)o.arms[j].rotation.z=.52
 }
 o.gun.visible=!!weapon;o.long.visible=weapon>1
 if(o.hero&&jumpV){o.legs[1].rotation.x=.82;o.knees[1].rotation.x=-1.06;o.knees[0].rotation.x=-.45}
 if(o.glb?.limbs)posePortrait(o,weapon,speed,dt)
 else if(o.glb)poseGlb(o,dt,speed,weapon,punch,side)
}