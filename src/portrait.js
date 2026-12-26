'use strict'
// Studio portrait exports have separate meshes in the same bind space (+Z forward).
// Assumes 1 world unit = 1 metre; speed (m/s) and dt come from pose() in models.js.
function portraitRig(o,model,height){
 const holder=new T.Group(),bones=[]
 const k=HERO_HEIGHT/height
 function joint(parent,x,y,z){
  const b=new T.Bone()
  b.position.set(x,y,z)
  parent.add(b);bones.push(b)
  return b
 }
 const hips=joint(holder,0,.965,0),chest=joint(hips,0,.08,0),head=joint(chest,0,.4,0),hair=joint(head,0,.12,0)
 const limbs=[-1,1].map(d=>{
  const thigh=joint(hips,d*.09,0,0),knee=joint(thigh,d*.015,-.46,0),foot=joint(knee,0,-.415,0)
  const arm=joint(chest,d*.155,.274,.04),elbow=joint(arm,d*.083,-.229,-.011)
  return {thigh,knee,foot,arm,elbow}
 })
 holder.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(bones)
 // Blend across cuffs, elbows, hips and knees to keep the seams closed.
 // Copy the list first: adding to holder must not disturb the loop.
 for(const m of [...model.children]){
  const name=m.userData.name||m.name,geo=m.geometry
  const l=limbs[+name.startsWith('Sağ')]
  const isHair=/saç|Saç|perçem|teller/.test(name)
  let chain=[chest],cuts=[]
  if(isHair||/Portre/.test(name)){chain=[chest,head];cuts=[[1.32,1.51]]}
  else if(/Boyun/.test(name)){chain=[chest,head];cuts=[[1.37,1.47]]}
  else if(/denim/.test(name)){chain=[l.foot,l.knee,l.thigh,hips];cuts=[[.06,.16],[.405,.605],[.84,1.015]]}
  else if(/ayakkabı/.test(name))chain=[l.foot]
  else if(/kol/.test(name)){chain=[l.elbow,l.arm,chest];cuts=[[1.025,1.155],[1.26,1.365]]}
  else if(/parmak| el/.test(name))chain=[l.elbow]
  else if(/Kemer/.test(name))chain=[hips]
  else if(/Tişört/.test(name)){chain=[hips,chest];cuts=[[1.04,1.21]]}
  geo.rotateY(pi)
  const pos=geo.attributes.position,indices=new Uint8Array(pos.count*4),weights=new Float32Array(pos.count*4)
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i)
   let j=0
   while(j<cuts.length&&y>=cuts[j][1])j++
   const t=j<cuts.length?T.MathUtils.smoothstep(y,...cuts[j]):0
   // Lower strands follow the spring bone.
   const h=isHair?.6*T.MathUtils.smoothstep(1.56-y,0,.3):0
   indices[4*i]=bones.indexOf(chain[j]);weights[4*i]=(1-t)*(1-h)
   if(t){indices[4*i+1]=bones.indexOf(chain[j+1]);weights[4*i+1]=t*(1-h)}
   indices[4*i+2]=bones.indexOf(hair);weights[4*i+2]=h
  }
  geo.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
  geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  m.material.skinning=true // needed up to three r128
  const mesh=new T.SkinnedMesh(geo,m.material)
  mesh.name=name;mesh.bind(skeleton,new T.Matrix4())
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.layers.enable(1)
  holder.add(mesh)
 }
 holder.scale.setScalar(k)
 const grip=group(limbs[1].elbow,.081,-.224,-.048)
 grip.scale.setScalar(1/k)
 const state={seen:false,speed:0,phase:0,move:0,hipY:.965,vy:0,sx:0,sv:0,sz:0,sw:0}
 return {holder,hips,chest,head,hair,limbs,grip,state}
}
function posePortrait(o,weapon,groundSpeed=0,frameDt=0){
 const {holder,hips,chest,head,hair,limbs,grip,state:s}=o.glb
 const {max,abs,exp,hypot,atan2,acos,sqrt,sign}=Math
 const {clamp,lerp,smoothstep}=T.MathUtils
 const airborne=jumpV!==0
 if(!s.seen){console.info('portrait.js v3 çalışıyor');s.seen=true}
 const dt=clamp(frameDt,0,.05)
 s.speed+=(groundSpeed/holder.scale.x-s.speed)*(1-exp(-dt*10))

 const speed=abs(s.speed),run=smoothstep(speed,1.8,3.8)
 s.move+=((airborne?0:smoothstep(speed,.08,.7))-s.move)*(1-exp(-dt*12))
 const w=s.move,duty=lerp(.6,.36,run)
 const freq=max(lerp(1.1,1.45,run),speed*duty/.9)
 s.phase=(s.phase+dt*freq*(sign(s.speed)||1)*(w>.01?1:0)+1)%1
 const stride=(sign(s.speed)||1)*speed*duty/freq

 // Foot targets: planted during stance, arcing during swing.
 let floor=Infinity,top=.958
 const legs=[0,1].map(j=>{
  const u=(s.phase+j*.5)%1
  let f,y=0,p=0
  if(u<duty){
   const q=u/duty
   f=stride*(.5-q)
   p=.25*(1-smoothstep(q,0,.2))-lerp(.55,.7,run)*smoothstep(q,.65,1)
  }else{
   const q=(u-duty)/(1-duty)
   f=stride*(smoothstep(q,0,1)-.5)
   y=sin(pi*q)*lerp(.07,.3,run)
   p=lerp(-lerp(.55,.7,run),.25,smoothstep(q,0,.8))
  }
  const ankle=.09+y+(p<0?sin(-p)*.13:sin(p)*.07)
  if(u<duty)top=min(top,ankle+sqrt(max(.1,.76-f*f)))
  // Pose supplied by the game, used when standing or airborne.
  const a=o.legs[j].rotation.x*(airborne?.9:.65),b=o.knees[j].rotation.x*(airborne?.95:.77)
  floor=min(floor,.875-.46*cos(a)-.415*cos(a+b))
  return {u,f,ankle,p,a,b}
 })
 const bounce=run*.05*max(0,sin(pi*2*(s.phase*2-duty*2)))
 const gaitY=top+bounce,stillY=.965-(airborne?0:floor)
 s.hipY+=(gaitY-s.hipY)*(1-exp(-dt*22))
 const hipY=lerp(stillY,s.hipY,w)
 hips.position.y=hipY
 // Standing: slow weight shift so the character never freezes.
 const sway=sin(time*.7)*(1-w)*(airborne||weapon?0:1)
 hips.position.x=sway*.03

 const breath=sin(time*1.9),beat=cos(pi*2*s.phase),idle=(1-w)*(airborne?0:1)
 hips.rotation.set(0,beat*lerp(.08,.13,run)*w,sin(pi*2*s.phase)*.04*w+sway*.035)
 chest.rotation.set(o.hips.rotation.x-lerp(.04,.22,run)*w+breath*.012,
  o.torso.rotation.y*.62-hips.rotation.y*(weapon?1:2),-hips.rotation.z*.8)
 chest.scale.set(1,1,1+breath*.006*(1+run))
 head.rotation.set((o.hips.rotation.x-chest.rotation.x)*.8,
  o.head.rotation.y*.62+(weapon?0:idle*sin(time*.5)*.4+hips.rotation.y*.7),-chest.rotation.z*.5)

 legs.forEach((g,j)=>{
  const {thigh,knee,foot,arm,elbow}=limbs[j],d=j?1:-1
  // Two bone inverse kinematics.
  const L1=.4602,L2=.415,dy=g.ankle-hipY,D=clamp(hypot(g.f,dy),.1,L1+L2-.002)
  const ikA=atan2(g.f,-dy)+acos(clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1))
  const ikB=-acos(clamp((D*D-L1*L1-L2*L2)/(2*L1*L2),-1,1))
  const a=lerp(g.a,ikA,w),b=lerp(g.b,ikB,w)
  thigh.rotation.set(a,0,-hips.rotation.z-hips.position.x/.875)
  knee.rotation.x=b
  foot.rotation.x=airborne?-.24:g.p*w-a-b

  const swing=cos(pi*2*(g.u-.04))
  arm.rotation.set(lerp(o.arms[j].rotation.x,-swing*lerp(.38,.95,run),w),0,
   -d*(lerp(.17,.1,run)+idle*breath*.025),'YXZ')
  elbow.rotation.x=lerp(o.elbows[j].rotation.x,lerp(.3-swing*.15,1.45-swing*.3,run),w)
  if(weapon&&(j||weapon>1)){
   const aim=o.arms[j].rotation.x-1.53
   const bend=j&&weapon>1?1.22:.22
   arm.rotation.set(1.45+aim-chest.rotation.x-bend*.5,j?.16:-.46,-d*.34,'YXZ')
   elbow.rotation.x=bend
   if(j){
    // Keep the barrel parallel to the camera while the body moves.
    grip.quaternion.copy(hips.quaternion).multiply(chest.quaternion)
     .multiply(arm.quaternion).multiply(elbow.quaternion).invert()
     .multiply(new T.Quaternion().setFromAxisAngle(vec(1,0,0),pi/2+aim))
   }
  }
 })

 // Hair: damped spring driven by vertical acceleration, speed and head turn.
 if(dt>0){
  const vy=(hipY-(s.prevY??hipY))/dt,acc=clamp((vy-s.vy)/dt,-20,20)
  s.prevY=hipY;s.vy=vy
  s.sv+=(-70*(s.sx+s.speed*.025)-8*s.sv+acc*.25)*dt
  s.sx=clamp(s.sx+s.sv*dt,-.16,.08)
  s.sw+=(-55*(s.sz-head.rotation.y*.08-hips.rotation.z)-6*s.sw)*dt
  s.sz=clamp(s.sz+s.sw*dt,-.1,.1)
 }
 hair.rotation.set(s.sx,0,s.sz)
}