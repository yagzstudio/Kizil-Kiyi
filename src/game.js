'use strict';
const defaults={volume:.46,mute:false,music:true,look:1,quality:1,invert:false}
const getSaved=(key,base)=>{try{return Object.assign({},base,JSON.parse(localStorage.getItem('kiyi_'+key)))}catch{return {...base}}}
const options=getSaved('audio',defaults)
const progress=getSaved('game',{cash:1250,stage:0,type:0,col:0,best:0,lap:0})
function save(){try{localStorage.setItem('kiyi_game',JSON.stringify(progress));localStorage.setItem('kiyi_audio',JSON.stringify(options))}catch{}}
const keys=new Set(),held=(...list)=>list.some(k=>keys.has(k)),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const vehicles=[],people=[],effects=[],rings=[],police=[],aircraft=[]
const guns=[
 {name:'Yumruk',icon:'fist',size:Infinity,rate:.37,damage:35},
 {name:'Tabanca',icon:'gun',size:12,rate:.235,damage:46},
 {name:'Makineli',icon:'rifle',size:30,rate:.088,damage:25},
 {name:'Pompalı',icon:'scatter',size:6,rate:.78,damage:94}]
const ammo=guns.map(g=>g.size)
let mode='home',ready=false,time=0,intro=0,hero,ride=null,starter,mainPlane,nearby,station,customPin=null
let mouseDown=false,aiming=false,weapon=0,fireDelay=0,reload=0,combo=0,punch=0,shake=0,hurt=0,health=100,stamina=100,stepClock=0,dead=0
let jumpV=0
let yaw=0,pitch=-.125,orbit=0,viewIndex=0,notice=0,heat=0,crimeDelay=0,copDelay=0
let stage=progress.stage,checkpoint=0,timer=0,gate,driftDistance=0,driftWait=0,streak=0
const race=[{x:0,z:300},{x:200,z:300},{x:200,z:500},{x:0,z:500},{x:-193,z:500}]
const circuit=[[500,400],[600,400],[600,100],[300,100],[300,300],[400,300],[400,600],[502,600]].map(([x,z])=>({x,z}))
let sprint=null
const flight=[{x:-216,y:34,z:240},{x:-216,y:64,z:-35},{x:-216,y:80,z:-328}]
const pos=()=>(ride||hero).p
function toast(msg,duration=2.5){
 $('toast').textContent=msg;$('toast').style.opacity=1;notice=duration
}
function addCar(...args){let c=vehicle(...args);vehicles.push(c);return c}
function createWorld(){
 graphics();quality();makeCity();environment()
 hero=person(-8.46,555.6,true);hero.down=0
 starter=addCar(-5.8,552,0,progress.type,palette[progress.col])
 mainPlane=addCar(-216,545,0,4,palette[0]);addCar(-239,525,0,4,palette[1])
 for(let i=0;i<=6;i++)for(let j=0;j<6;j++){
  if(i>0||j<3)addCar(i*100-6.55,j*100+rand(17,77),pi,pick([0,1,2]),pick(palette))
  if((i+j)%2===0)addCar(i*100+rand(17,73),j*100+6.48,-pi/2,pick([1,2]),pick(palette))
 }
 for(let i=0;i<7;i++)for(let dir of [-1,1])for(let axis of ['x','z']){
  const lane=i*100+(axis==='z'?-dir:dir)*2.26
  for(let n=0;n<2;n++){
   const u=n*300+rand(30,265)
   let v=addCar(axis==='x'?u:lane,axis==='z'?u:lane,axis==='x'?-dir*pi/2:dir===1?pi:0,pick([0,1,1,2]),pick(palette),true)
   v.axis=axis;v.dir=dir;v.cruise=rand(7,15);v.speed=v.cruise
  }
 }
 for(let i=0;i<3;i++)aircraft.push(vehicle(260*i,104,0,4,palette[i]))
 for(let i=0;i<72;i++){
  const x=i<10?-12:pick([0,1,2,3,4,5,6])*100+pick([-11,11]),z=i===0?547:i===1?566:rand(5,605)
  let o=person(x,z);o.down=0;o.dir=pick([-1,1]);o.line=x;o.speed=rand(1,1.85);people.push(o)
 }
 for(let pt of flight){
  let g=group(scene,pt.x,pt.y,pt.z),b=new Batch(g)
  b.shape(new T.TorusGeometry(23,.65,6,64),0xffbb35,0,0,0,1,1,1,0,0,0,lit)
  for(let i=0;i<12;i++)b.ball(0xfff8cf,23*sin(i*pi/6),23*cos(i*pi/6),0,1.18,1.18,1.18,0,0,0,lit)
  b.finish(false);g.visible=false;rings.push(g)
 }
 if(stage===3&&!ride)timer=-1
 gate=group(scene);gate.visible=false
 let gb=new Batch(gate),gm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide})
 gb.tube(0xffbc38,0,1.11,0,7.73,2.1,0,0,0,gm,48)
 gb.shape(new T.TorusGeometry(7.72,.132,6,48),0xffdf8a,0,.165,0,1,1,1,pi/2,0,0,lit)
 gb.finish(false)
 for(let i=0;i<34;i++){
  const g=glow(scene,0xffc483,0,0,0,2.35,1.25,.435);g.visible=false;lightPool.push(g)
 }
 ready=true
}
const lightPool=[]
function quality(){
 renderScale=[.7,1,1.18][options.quality]
 if(renderer){renderer.shadowMap.enabled=options.quality>0;resize()}
}
function getWall(p,r=.4,h=p.y){
 for(const w of walls)if(h<w.max.y&&p.x>w.min.x-r&&p.x<w.max.x+r&&p.z>w.min.z-r&&p.z<w.max.z+r)return w
 return null
}
function blocked(p,r){return !land(p.x,p.z,r)||getWall(p,r)||hitsScenery(p,r)}
function moveFoot(o,dx,dz){
 let p=o.p
 p.x+=dx;if(blocked(p,.39))p.x-=dx
 p.z+=dz;if(blocked(p,.39))p.z-=dz
}
function focus(){
 station=null;nearby=null
 if(!sprint&&dist(pos(),spots.port)<13&&abs(ride?.speed||0)<4&&!ride?.plane)station='port'
 for(let key of ['garage','shop'])if(dist(pos(),spots[key])<11&&(!ride||!ride.plane)&&abs(ride?.speed||0)<4)station=key
 if(!ride){
  let d=5.5
  for(let v of vehicles){
   let r=dist(v.p,hero.p)
   if(r<d&&abs(v.speed)<7&&v.p.y<2){nearby=v;d=r}
  }
 }
}
function board(v){
 jumpV=0;ride=v;v.assist=null;v.ai=false;v.pursue=false;v.speed=0;hero.root.visible=false
 yaw=v.yaw;pitch=-.14;orbit=0;fireDelay=0;reload=0;punch=0;aiming=mouseDown=false
 sound.effect('enter');toast(v.plane?'Martı • Tek motorlu':fleet[v.type].name,1.5)
}
function exitCar(){
 if(!ride)return
 if(abs(ride.speed)>6||ride.p.y>1){toast('İnmek için önce dur.');return}
 let v=ride
 if(sprint){cancelSprint();toast('Tur iptal edildi')}
 let places=[-1.92,1.92,-3,3].map(d=>vec(v.p.x+cos(v.yaw)*d,.08,v.p.z-sin(v.yaw)*d))
 let spot=places.find(p=>!blocked(p,.41))
 if(!spot){toast('Kapı kapalı. Aracı biraz kaydır.');return}
 hero.root.visible=true;hero.p.copy(spot);hero.yaw=v.yaw
 ride=null;driftDistance=0;streak=0;v.speed=0;sound.effect('enter');pitch=-.12
}
function interact(key){
 focus()
 if(key==='KeyE'&&station&&!sprint){openPanel(station);return}
 if(ride)exitCar()
 else if(nearby)board(nearby)
 else toast('Bir araca yaklaş.')
}
function repair(v){
 v.hp=100
 for(let w of v.wheels){w.flat=false;w.wheel.scale.setScalar(1);w.pivot.position.y=.385}
 v.body.position.y=0;v.body.rotation.set(0,0,0);v.slide=0
}
function garage(type,col){
 let old=ride
 if(old){discardCar(old);vehicles.splice(vehicles.indexOf(old),1);if(old===starter)starter=null}
 progress.type=type;progress.col=col
 starter=addCar(19,451,pi/2,type,palette[col]);board(starter);save()
 if(stage<=1)advance(2,300,'Garaj açıldı')
}
function recover(target='home',withCar=false){
 cancelSprint()
 let place=spots[target]
 driftDistance=0;streak=0
 if(ride){
  ride.speed=0;ride.pitch=0;ride.bank=0;ride.p.y=0;ride.assist=null;ride.body.rotation.set(0,0,0)
  if(ride.plane&&stage===6){stage=progress.stage=5;save()}
 }
 if(withCar&&ride&&!ride.plane){
  ride.p.set(place.x,0,place.z);ride.yaw=0;ride.slide=0
 }else{
  if(ride?.plane){ride.p.set(-216,0,545);ride.yaw=0;repair(ride)}
  ride=null;hero.root.visible=true;jumpV=0
  hero.p.set(place.x-2.4,.079,place.z+2.3)
  if(target==='air'){
   mainPlane.p.set(-216,0,545);mainPlane.yaw=mainPlane.speed=mainPlane.pitch=mainPlane.bank=0;repair(mainPlane)
  }
 }
 yaw=0;pitch=-.135;orbit=0;customPin=null
 if(stage===3){checkpoint=0;timer=-1}
 if(stage===5){checkpoint=0}
 focus()
}
function advance(next,reward,msg){
 stage=progress.stage=next;progress.cash+=reward;checkpoint=0;timer=0;customPin=null
 save();sound.effect('win');toast(msg+(reward?'   +₺'+reward:''),3.2)
}
function mission(){
 let title='',text='',hint='',pt=null,p=pos()
 switch(stage){
  case 0:
   title='01  /  İlk kontak';text='Bir otomobile bin';hint='Araca yaklaş ve F tuşuna bas';pt=starter?.p||spots.home;break
  case 1:
   title='01  /  İlk kontak';text='Kıyı Garajı’ndan bir araç seç';hint='Turkuaz alanda dur ve E’ye bas';pt=spots.garage;break
  case 2:
   title='02  /  Yol hazırlığı';text='Atlas Tamir’de bakım yaptır';hint='Turuncu alanda dur ve E’ye bas';pt=spots.shop;break
  case 3:
   title='03  /  Son teslimat';text='Kargoyu havaalanına götür';hint=(ride&&!ride.plane?'Geçiş '+(checkpoint+1)+' / '+race.length+'  •  '+max(0,timer).toFixed(1)+' sn  •  80 sn altı +₺500':'Bir otomobile bin');pt=race[checkpoint];break
  case 4:
   title='04  /  Kalkış';text='Pistteki uçağa bin';hint='Aracı durdur, F ile in ve uçağa yaklaş';pt=mainPlane.p;break
  case 5:
   title='04  /  Bulut hattı';text='Gökyüzündeki halkalardan geç';hint=ride?.plane?'Halka '+(checkpoint+1)+' / 3  •  Hedef irtifa '+flight[checkpoint].y+' m':'Havaalanında bir uçağa bin';pt=ride?.plane?flight[checkpoint]:mainPlane.p;break
  case 6:
   title='05  /  Eve dönüş';text='Piste in ve uçağı durdur';hint=ride?.assist?'İniş yardımı devrede':ride?.plane?'H ile iniş yardımı • ↓ alçal • S fren':'Havaalanında bir uçağa bin';pt=spots.air;break
  default:
   title='Mercan Körfezi';text='Serbest sürüş';hint='Yeni bir yarış için Atlas Tamir’e git';pt=null
 }
 if(sprint){
  title='Körfez Sprint • '+(sprint.index+1)+' / '+circuit.length
  text=sprint.time<0?'Hazır ol • '+Math.ceil(-sprint.time):sprint.time.toFixed(2)+' sn'
  pt=circuit[sprint.index];hint='Altın 95 sn  •  '+(progress.lap?'Rekor '+progress.lap+' sn':'8 geçiş noktası')
 }else if(customPin){pt=customPin;title='Harita  /  Özel hedef';text='İşaretli konuma git';hint='M ile hedefi kaldır'}
 return {title,text,hint,pt}
}
function tasks(dt){
 let p=pos()
 if(sprint){
  sprint.time+=dt
  let pt=circuit[sprint.index]
  if(dist(p,pt)<13.5&&sprint.time>=0){
   sprint.index++
   if(sprint.index===circuit.length){
    let secs=+sprint.time.toFixed(2),reward=secs<=95?2200:secs<=135?1400:850
    if(!progress.lap||progress.lap>secs)progress.lap=secs
    cancelSprint();progress.cash+=reward;save();toast('Finiş • '+secs+' sn   +₺'+reward,4);sound.effect('win')
    return
   }
   sound.effect('click');pt=circuit[sprint.index]
  }
  gate.visible=true;gate.position.set(pt.x,.04,pt.z)
  return
 }
 if(customPin&&dist(p,customPin)<8){customPin=null;toast('Hedefe ulaştın.')}
 if(stage===0&&ride&&!ride.plane)advance(1,0,'Kıyı Garajı seni bekliyor')
 if(stage===3){
  if(timer>=0)timer+=dt
  if(ride&&!ride.plane){
   if(timer<0)timer=0
   if(dist(p,race[checkpoint])<14){
    if(++checkpoint===race.length){
     if(!progress.best||timer<progress.best)progress.best=+timer.toFixed(1)
     advance(4,timer<=80?1500:1000,'Teslimat tamam • '+timer.toFixed(1)+' sn')
    }else sound.effect('click')
   }
  }
 }
 if(stage===4&&ride?.plane)advance(5,0,'W ile hızlan • ↑ ile yüksel')
 if(stage===5&&ride?.plane){
  let r=flight[checkpoint]
  if(hypot(p.x-r.x,p.y-r.y)<24&&abs(p.z-r.z)<13){
   if(++checkpoint===3)advance(6,1800,'Bulut hattı tamamlandı')
   else sound.effect('win')
  }
 }
 if(stage===6&&ride?.plane&&p.y<.15&&abs(ride.speed)<2&&abs(p.x+216)<17&&p.z>=0&&p.z<=625)advance(7,2000,'Mercan Körfezi • Tüm görevler tamam!')
 gate.visible=stage===3&&!customPin
 if(gate.visible){let pt=race[checkpoint];gate.position.set(pt.x,.04,pt.z)}
 rings.forEach((g,i)=>{g.visible=stage===5&&i>=checkpoint;g.rotation.z+=dt*.15})
}
function drive(v,dt){
 let gas=held('KeyW'),brake=held('KeyS'),drift=held('Space'),dir=+held('KeyA')-held('KeyD'),spec=fleet[v.type]
 let flats=v.wheels.filter(w=>w.flat),n=flats.length,p=v.p
 v.steer=ease(v.steer,dir,dt*7)
 let top=spec.max*(1-.17*n)*(.55+.0045*v.hp)
 let accel=gas?(v.speed<0?27:spec.power):brake?(v.speed>0?-29:-9):0
 v.speed+=dt*accel
 let drag=dt*(1.12+.0028*v.speed*v.speed+n*1.6+(drift?17:0))
 v.speed=Math.sign(v.speed)*max(0,abs(v.speed)-drag)
 v.speed=clamp(v.speed,-12,top)
 let steerRate=spec.turn*(drift?1.27:1)/(1+abs(v.speed)*.017)
 let pull=flats.reduce((a,w)=>a-w.side,0)*.115
 v.yaw+=dt*(v.steer*steerRate+pull)*clamp(v.speed*.29,-1,1)
 v.slide=ease(v.slide,v.steer*v.speed*(drift?.61:.065+.107*storm.value),dt*(drift?3:6))
 const old=p.clone(),f=sin(v.yaw),g=cos(v.yaw)
 p.x+=(-f*v.speed+g*v.slide)*dt;p.z+=(-g*v.speed-f*v.slide)*dt
 let bad=false
 for(let i of [-1.31,0,1.31]){
  let q=vec(p.x+i*f,0,p.z+i*g)
  if(blocked(q,.99)){bad=true;break}
 }
 for(let o of vehicles)if(o!==v&&o.p.y<2&&dist(o.p,p)<6&&dist(o.p,p)<dist(o.p,old)&&carsOverlap(v,o)){
  bad=true;o.wait=1.8;if(o.ai)o.speed=0;break
 }
 if(bad){
  p.copy(old);v.slide=0
  if(abs(v.speed)>4){shake=.24;sound.effect('crash');v.hp=max(0,v.hp-abs(v.speed)*.9);hitPlayer(max(0,abs(v.speed)-16)*.55)}
  v.speed*=-.19
 }
 let roll=flats.reduce((a,w)=>a-w.side,0)*.049,lean=flats.reduce((a,w)=>a-w.end,0)*.026
 v.body.rotation.z=ease(v.body.rotation.z,roll+v.steer*v.speed*.0019,dt*10)
 v.body.rotation.x=ease(v.body.rotation.x,lean+accel*.001,dt*10)
 v.body.position.y=-.044*n
 v.tail.material.opacity=brake||drift?1:.27
 skid(v,dt,drift,n,bad)
 if((drift||n>0)&&abs(v.speed)>7&&Math.random()<.6)for(let w of v.wheels)if(w.flat||w.end>0&&drift){
  let point=w.pivot.getWorldPosition(vec());point.y=.2;spark(point,0xb9afa5,2,1.4)
 }
}
function fly(v,dt){
 let p=v.p,ground=p.y<.04,up=held('ArrowUp','Space'),down=held('ArrowDown','ControlLeft')
 if(!v.assist){
 v.speed=clamp(v.speed+dt*(held('KeyW')?15:held('KeyS')?-23:ground?-6:-1.4),0,79)
 let steer=+held('KeyA','ArrowLeft')-held('KeyD','ArrowRight')
 v.bank=ease(v.bank,ground?0:steer*.62,dt*3.8)
 v.yaw+=dt*steer*clamp(v.speed/6,0,1)*(ground?1.14:.765)
 let target=v.speed<19?(ground?0:-.27):down?-.32:up?.365:p.y<10&&v.speed>35?.164:0
 if(p.y>215)target=-.136
 v.pitch=ease(v.pitch,target,dt*3.6)
 }else approach(v,dt)
 let step=v.speed*dt*cos(v.pitch)
 p.x-=sin(v.yaw)*step;p.z-=cos(v.yaw)*step
 p.y=clamp(p.y+sin(v.pitch)*max(18,v.speed)*dt,0,235)
 if(p.y===0&&v.pitch<0)v.pitch=0
 v.body.rotation.x=v.pitch;v.body.rotation.z=v.bank
 if(getWall(p,2.3)||(!land(p.x,p.z)&&p.y<.12)||p.z< -990||p.z>1430||p.x< -1080||p.x>1350){
  recover('air');toast('Uçak piste geri getirildi.');sound.effect('crash');shake=.24
  if(stage===6){stage=progress.stage=5;save()}
 }
}
function traffic(dt){
 for(let v of vehicles){
  if(v.ai){
   v.wait-=dt
   // Yield to cross traffic and slow down before other vehicles in this lane.
   for(let o of vehicles){
    if(o===v||o.p.y>1)continue
    let dx=o.p.x-v.p.x,dz=o.p.z-v.p.z,along=(v.axis==='x'?dx:dz)*v.dir,side=abs(v.axis==='x'?dz:dx)
    if(along<=0||along>9)continue
    if(side<1.78&&(!o.ai||o.axis===v.axis||v.axis==='z')||v.axis==='z'&&o.ai&&o.axis==='x'&&side<8&&along>4.7){v.wait=.22;break}
   }
   let near=dist(v.p,pos())<6
   if(near&&v!==ride&&dist(v.p,pos())<(ride?5.5:4.25))v.wait=.55
   let slow=v.wheels.some(w=>w.flat)
   v.speed=ease(v.speed,v.wait>0||slow?0:v.cruise,dt*5)
   let u=v.p[v.axis]+=v.dir*v.speed*dt
   if(u>614||u< -14)v.p[v.axis]=u>614?-13:613
  }
  v.root.visible=v===ride||dist(v.p,pos())<285||mode==='intro'
  if(!v.root.visible)continue
  v.root.rotation.y=v.yaw
  if(v.prop){v.prop.rotation.z+=dt*(v===ride?15+v.speed:0);v.shadow.visible=v.p.y<7;v.shadow.position.y=.135-v.p.y}
  for(let w of v.wheels){
   w.wheel.rotation.x-=v.speed*dt*2.76
   if(w.end<0)w.pivot.rotation.y=v.steer*.49
  }
  for(let j=0;j<v.sirens.length;j++)v.sirens[j].visible=sin(time*20+j*pi)>0
 }
 aircraft.forEach((v,i)=>{
  let a=time*.056+i*tau/3
  v.p.set(164+560*cos(a),118+21*i,260+478*sin(a));v.root.rotation.y=pi-a;v.body.rotation.z=.16;v.prop.rotation.z+=dt*50
 })
}
function walking(dt){
 if(held('Space')&&hero.p.y<.081&&jumpV<=0&&stamina>=11){
  jumpV=5.25;stamina-=10;keys.delete('Space');sound.effect('step')
 }
 jumpV-=dt*12.4
 hero.p.y=max(.079,hero.p.y+jumpV*dt)
 if(hero.p.y<=.079)jumpV=0
 hero.shadow.position.y=.132-hero.p.y
 let x=+held('KeyD')-held('KeyA'),z=+held('KeyW')-held('KeyS')
 let len=hypot(x,z),sprint=!aiming&&held('ShiftLeft','ShiftRight')&&len&&stamina>1
 stamina=clamp(stamina+dt*(sprint?-7:6),0,100)
 let speed=len?(sprint?8.2:aiming?2.48:4.48):0
 if(len){
  let dx=(cos(yaw)*x-sin(yaw)*z)/len,dz=(-sin(yaw)*x-cos(yaw)*z)/len
  let old=hero.p.clone()
  moveFoot(hero,dx*speed*dt,dz*speed*dt)
  for(let v of vehicles)if(v.p.y<2&&dist(v.p,hero.p)<4&&personClearance(hero.p,v)<.26&&personClearance(hero.p,v)<personClearance(old,v))hero.p.copy(old)
  if(!weapon&&!punch)hero.yaw=turn(hero.yaw,atan2(-dx,-dz),dt*14)
  stepClock-=dt;if(stepClock<0){stepClock=sprint?.24:.36;sound.effect('step')}
 }
 if(weapon||aiming)hero.yaw=turn(hero.yaw,yaw,dt*20)
 hero.hit=max(0,hero.hit-dt*3)
 pose(hero,dt,speed,weapon,sin(punch*pi),combo%2,pitch)
}
function hitPlayer(n){
 if(!n||dead)return
 health=max(0,health-n);hurt=.65;hero.hit=.4
 if(!health){dead=2.2;toast('Bayıldın • Sahile dönüyorsun',2.2)}
}
function npcTick(dt){
 for(let o of people){
  let d=dist(o.p,pos());o.root.visible=d<86
  if(!o.root.visible)continue
  o.hit=max(0,o.hit-dt*3);o.panic=max(0,o.panic-dt);o.angry=max(0,o.angry-dt);o.wait-=dt
  o.down=ease(o.down,o.hp<=0?1:0,dt*7)
  if(o.hp<=0){
   if(o.wait<0){o.hp=100;o.panic=6}
   pose(o,dt,0);continue
  }
  if(ride&&d<3.2&&abs(ride.speed)>5&&ride.p.y<1.5&&personClearance(o.p,ride)<.21){strike(o,abs(ride.speed)*5);continue}
  let speed=o.speed,dir=o.dir>0?pi:0,atk=0
  if(o.panic>0||o.angry>0){
   dir=atan2(o.p.x-pos().x,o.p.z-pos().z);speed=4.34
   if(o.panic>0||ride){dir+=pi;speed=5.6}
   else if(d<1.72){
    speed=0
    if(o.wait<=0){hitPlayer(7);o.wait=1.16;sound.effect('punch')}
    atk=clamp((o.wait-.86)/.26,0,1)
   }
  }else{
   if(o.p.z>610)o.dir=-1
   if(o.p.z<0)o.dir=1
   dir=atan2(clamp(o.p.x-o.line,-3,3),-o.dir)
   if(d<1.23)speed=0
  }
  o.yaw=turn(o.yaw,dir,dt*7)
  if(o.hit<=0){
   let old=o.p.clone()
   moveFoot(o,-sin(o.yaw)*speed*dt,-cos(o.yaw)*speed*dt)
   for(let v of vehicles)if(v.p.y<1.7&&dist(v.p,o.p)<3.35&&personClearance(o.p,v)<.31&&personClearance(old,v)>personClearance(o.p,v)){o.p.copy(old);o.dir*=-1;break}
   if(speed>0&&o.p.distanceToSquared(old)<.0000001&&o.panic<=0&&o.angry<=0)o.dir*=-1
  }
  pose(o,dt,speed,0,atk)
 }
}
function offense(n){
 heat=min(3,heat+n);crimeDelay=8
}
function policeTick(dt){
 crimeDelay-=dt;copDelay-=dt
 if(crimeDelay<0)heat=max(0,heat-dt*.115)
 if(heat>=1&&police.length<Math.ceil(heat)&&copDelay<0&&pos().x>-15&&pos().y<3){
  let p=pos(),x=clamp(Math.round(p.x/100)*100,0,600),z=p.z+(p.z<300?56:-56)
  let v=addCar(x+2,z,p.z<300?0:pi,3,0x142842)
  v.pursue=true;police.push(v);copDelay=6
 }
 for(let c of [...police]){
  let p=pos(),d=dist(c.p,p)
  if(!c.pursue||!heat||d>250){
   police.splice(police.indexOf(c),1)
   if(c.pursue){discardCar(c);vehicles.splice(vehicles.indexOf(c),1)}
   continue
  }
  let dx=p.x-c.p.x,dz=p.z-c.p.z
  if(d>20&&laneDist(c.p.x)<6&&laneDist(c.p.z)>6)dx=0
  else if(d>20&&laneDist(c.p.z)<6&&laneDist(c.p.x)>6)dz=0
  c.yaw=turn(c.yaw,atan2(-dx,-dz),dt*5)
  c.speed=ease(c.speed,d<4||c.wheels.some(w=>w.flat)?0:min(32,d*1.27),dt*3)
  let old=c.p.clone();c.p.x-=sin(c.yaw)*c.speed*dt;c.p.z-=cos(c.yaw)*c.speed*dt
  if(blocked(c.p,1.2))c.p.copy(old)
  c.wait-=dt
  if(d<6&&c.wait<=0&&p.y<2){c.wait=1.25;hitPlayer(ride?5:9);sound.effect('punch')}
 }
}

const debrisMat=new T.MeshBasicMaterial({color:0xffc76a}),lineMat=new T.LineBasicMaterial({color:0xffe895,transparent:true,opacity:.8})
function spark(at,col,count,power){
 for(let j=0;j<count&&effects.length<110;j++){
  const obj=mesh(scene,cube,col===0xb9afa5?smokeMat:debrisMat,at.x,at.y,at.z,false)
  obj.scale.setScalar(rand(.026,.086))
  effects.push({obj,vel:vec(rand(-1,1),rand(.25,1),rand(-1,1)).multiplyScalar(power),life:rand(.12,.39),smoke:col===0xb9afa5})
 }
}
const smokeMat=new T.MeshBasicMaterial({color:0xddcec3,transparent:true,opacity:.27,depthWrite:false})
function effectTick(dt){
 for(let i=effects.length-1;i>=0;i--){
  let e=effects[i]
  if((e.life-=dt)<=0){
   scene.remove(e.obj);if(e.obj.isLine)e.obj.geometry.dispose();effects.splice(i,1);continue
  }
  if(e.vel){e.obj.position.addScaledVector(e.vel,dt);e.vel.y-=dt*(e.smoke?1:8);if(e.smoke)e.obj.scale.addScalar(dt*.54)}
 }
}
function strike(o,n){
 o.hp-=n;o.hit=1;o.wait=o.hp<=0?14:.6
 if(weapon||o.hp<30||ride){o.panic=8;o.angry=0}else o.angry=9
 offense(weapon?.76:.39)
}
function reloadGun(){
 if(!weapon||reload||ammo[weapon]===guns[weapon].size)return
 reload=weapon===3?1.56:1.08;sound.effect('reload')
}
function selectGun(i){
 weapon=i;reload=0;fireDelay=.09;mouseDown=false;punch=0;sound.effect('click')
}
const ray=new T.Ray(),testPoint=vec(),aimBox=new T.Box3(),tireSphere=new T.Sphere()
function aimHit(){
 camera.updateMatrixWorld()
 ray.set(camera.position,camera.getWorldDirection(vec()))
 let best={d:134,hit:null}
 function check(point,hit,wheel=null){
  if(point){
   let d=point.distanceTo(ray.origin)
   if(d<best.d)best={d,hit,wheel}
  }
 }
 for(let b of walls)check(ray.intersectBox(b,testPoint),null)
 if(ray.direction.y<-.001)check(ray.at(-ray.origin.y/ray.direction.y,testPoint),null)
 for(let o of people)if(o.hp>0&&o.root.visible){
  aimBox.setFromCenterAndSize(vec(o.p.x,1,o.p.z),vec(.74,1.91,.74))
  check(ray.intersectBox(aimBox,testPoint),o)
 }
 for(let v of vehicles)if(dist(v.p,hero.p)<138){
  v.root.updateMatrixWorld()
  let localRay=ray.clone().applyMatrix4(v.root.matrixWorld.clone().invert())
  aimBox.set(vec(-1,.36,-2.32),vec(1,v.type===2?1.95:1.32,2.32))
  if(v.plane)aimBox.set(vec(-.85,.78,-3.5),vec(.85,2.9,4.9))
  if(localRay.intersectBox(aimBox,testPoint))check(testPoint.applyMatrix4(v.root.matrixWorld),v)
  for(let w of v.wheels){
   tireSphere.set(w.pivot.position,.439)
   if(localRay.intersectSphere(tireSphere,testPoint))check(testPoint.applyMatrix4(v.root.matrixWorld),v,w)
  }
 }
 best.at=ray.at(best.d,vec())
 return best
}
function fire(){
 if(ride||fireDelay>0||reload>0||dead)return
 const g=guns[weapon]
 if(!ammo[weapon]){reloadGun();return}
 fireDelay=g.rate
 if(!weapon){
  combo++;punch=1;sound.effect('punch')
  let target=null,best=2.32
  for(let o of people){
   let d=dist(o.p,hero.p)
   if(o.hp>0&&d<best&&abs(angle(atan2(hero.p.x-o.p.x,hero.p.z-o.p.z)-yaw))<1.65){target=o;best=d}
  }
  if(target){
   hero.yaw=atan2(hero.p.x-target.p.x,hero.p.z-target.p.z);strike(target,g.damage)
   moveFoot(target,-sin(hero.yaw)*.28,-cos(hero.yaw)*.28);shake=.059
  }else hero.yaw=yaw
  return
 }
 ammo[weapon]--;sound.effect('shot');shake=weapon===3?.113:.048
 let {at,hit,wheel,d}=aimHit()
 let start=hero.gun.getWorldPosition(vec())
 let tracer=new T.Line(new T.BufferGeometry().setFromPoints([start,at]),lineMat)
 scene.add(tracer);effects.push({obj:tracer,life:.053})
 spark(start,0xffffaa,5,1.36)
 if(d<134)spark(at,0xffa93b,8,4)
 if(hit?.hips)strike(hit,g.damage*(weapon===3&&d>19?.43:1))
 else if(hit){
  if(wheel&&!wheel.flat){
   wheel.flat=true;wheel.pivot.position.y=.242;wheel.wheel.scale.set(1,.66,.66)
   hit.body.position.y-=.042;sound.effect('flat');toast('Lastik patladı',1.25)
  }else hit.hp=max(0,hit.hp-9)
  offense(.24)
 }else offense(.08)
 for(let o of people)if(dist(o.p,hero.p)<28)o.panic=6
 if(!ammo[weapon])reloadGun()
}
function cameraTick(dt){
 let p=pos(),plane=ride?.plane,car=ride&&!plane
 if(ride){
  orbit-=dt
  if(orbit<=0&&abs(ride.speed)>1){
   yaw=turn(yaw,ride.yaw,dt*(plane?4:5))
   pitch=ease(pitch,plane?-.117+ride.pitch*.42:-.172,dt*3.6)
  }
 }
 const nearAim=!ride&&aiming&&weapon
 let distance=plane?15.4:car?[6.95,4.77,9.75][viewIndex]:nearAim?1.7:[3.85,2.5,5.18][viewIndex]
 let field=nearAim?46:ride?65+min(12,abs(ride.speed)*.18):62
 camera.fov=ease(camera.fov,field,dt*9);camera.updateProjectionMatrix()
 let shoulder=ride?0:nearAim?.59:.52
 let target=vec(p.x+cos(yaw)*shoulder,p.y+(plane?3.27:car?1.57:1.47),p.z-sin(yaw)*shoulder)
 let offset=vec(sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch))
 ray.set(target,offset)
 for(let b of walls)if(ray.intersectBox(b,testPoint))distance=min(distance,max(.26,testPoint.distanceTo(target)-.22))
 camera.position.copy(target).addScaledVector(offset,distance)
 camera.position.y=max(.26,camera.position.y)
 camera.rotation.order='YXZ';camera.rotation.set(pitch+rand(-1,1)*shake*.11,yaw+rand(-1,1)*shake*.105,plane?ride.bank*.22:0)
 camera.updateMatrixWorld()
}
function introTick(dt){
 intro+=dt
 const t=clamp(intro/5.75,0,1),a=(1-t)**2
 camera.position.set(-8.2-47*a,2.1+23*a,559.4+43*a)
 camera.lookAt(-7+24*a,1.19+2*a,550-119*a)
 if(t>=1)skipIntro()
}
function skipIntro(){
 mode='play';$('cinema').hidden=true;$('hud').hidden=false;cameraTick(1);focus()
}
function simulate(dt){
 time+=dt;spinner.rotation.z=time*.063
 if(mode==='intro'){introTick(dt);traffic(dt);npcTick(dt);return}
 if(mode!=='play')return
 if(dead>0){
  dead-=dt
  if(dead<=0){health=100;dead=0;heat=0;recover();progress.cash=max(0,progress.cash-150);save()}
  return
 }
 fireDelay-=dt;punch=max(0,punch-dt*3.35);shake=max(0,shake-dt*.9);hurt=max(0,hurt-dt*1.36)
 if(reload>0){reload-=dt;if(reload<=0){ammo[weapon]=guns[weapon].size;reload=0}}
 if(mouseDown)fire()
 if(ride){if(ride.plane)fly(ride,dt);else if(!sprint||sprint.time>=0)drive(ride,dt)}
 else walking(dt)
 if(heat===0&&health<100)health=min(100,health+dt*.84)
 policeTick(dt);traffic(dt);npcTick(dt);effectTick(dt);tasks(dt);focus();cameraTick(dt)
 if((notice-=dt)<0)$('toast').style.opacity=0
}
function renderWorld(){
 let k=0
 for(let pt of lamps){
  if(k>=lightPool.length)break
  if(hypot(pt[0]-camera.position.x,pt[2]-camera.position.z)<112){
   let s=lightPool[k++];s.position.set(...pt);s.visible=true
  }
 }
 while(k<lightPool.length)lightPool[k++].visible=false
 drawScene(time)
}

function assistLanding(v){
 if(v.assist){v.assist=null;toast('Manuel uçuş');return}
 if(v.p.y<4){toast('İniş yardımı havada kullanılabilir.');return}
 const d=v.p.z<310?1:-1,edge=d===1?0:620
 let route=[
  {x:-410,z:edge-325*d,y:96},
  {x:-216,z:edge-394*d,y:70},
  {x:-216,z:edge-150*d,y:40},
  {x:-216,z:edge+100*d,y:0},
  {x:-216,z:edge+385*d,y:0}
 ]
 if(abs(v.p.x+216)<38&&(edge-v.p.z)*d>230&&abs(angle(v.yaw-(d>0?pi:0)))<.85)route.splice(0,2)
 v.assist=route;toast('İniş yardımı • Mercan pisti')
}
function approach(v,dt){
 const target=v.assist[0],p=v.p,d=dist(p,target)
 const hdg=atan2(p.x-target.x,p.z-target.z),turnBy=angle(hdg-v.yaw)
 const final=v.assist.length<=2,braking=v.assist.length===1&&p.y<.18
 let speed=braking?0:final?34:49
 v.speed=ease(v.speed,speed,dt*1.3)
 v.yaw+=clamp(turnBy*2.4,-1.17,1.17)*dt
 v.bank=ease(v.bank,braking?0:clamp(turnBy,-.61,.61),dt*4.2)
 const slope=braking?0:atan2(target.y-p.y,max(7,d))*(final?1.05:1.32)
 v.pitch=ease(v.pitch,clamp(slope,-.42,.36),dt*4.5)
 if(d<(final?5:43)&&v.assist.length>1)v.assist.shift()
 if(braking&&v.speed<1.6){v.assist=null;v.speed=0;v.pitch=0;toast('Piste indin. F ile uçaktan inebilirsin.')}
}

const skidTrack=new T.InstancedMesh(flat,new T.MeshBasicMaterial({color:0x100f18,opacity:.63,transparent:true,depthWrite:false}),700)
skidTrack.count=0;skidTrack.frustumCulled=false;scene.add(skidTrack)
let nextMark=0
function skid(v,dt,brake,n,crash){
 const sliding=(brake||abs(v.slide)>4)&&abs(v.speed)>7
 if(crash){driftDistance=0;streak=0}
 if(sliding||n){
  const q=sin(v.yaw),g=cos(v.yaw)
  for(let w of v.wheels)if((sliding&&w.end===1)||w.flat){
   let x=v.p.x+q*w.end*1.46+g*w.side*.965
   let z=v.p.z+g*w.end*1.46-q*w.side*.965
   let y=laneDist(x)<9||laneDist(z)<9?.028:.114
   if(x< -12)y=.118
   let now=vec(x,y,z)
   if(w.last){
    let len=now.distanceTo(w.last)
    if(len<.28)continue
    if(len<2.2){
     let mid=now.clone().lerp(w.last,.5)
     rot.set(-pi/2,atan2(now.x-w.last.x,now.z-w.last.z),0,'YXZ')
     mat4.makeRotationFromEuler(rot).scale(temp.set(.206,len+.05,1)).setPosition(mid)
     skidTrack.setMatrixAt(nextMark,mat4);nextMark=(nextMark+1)%700
     skidTrack.count=min(700,skidTrack.count+1);skidTrack.instanceMatrix.needsUpdate=true
    }
   }
   w.last=now
  }
 }else for(let w of v.wheels)w.last=null
 if(sliding&&abs(v.slide)>2.2&&!crash){
  driftDistance+=abs(v.speed)*dt;driftWait=1.24
  streak=Math.round(driftDistance*min(9,2+driftDistance/8))
  if(Math.random()<dt*7)sound.tone(980,565,.24,.031,'sawtooth',0,1150)
 }else if((driftWait-=dt)<0&&driftDistance){
  if(streak>25){let reward=Math.ceil(streak/4);progress.cash+=reward;save();toast('Drift • '+streak+' puan  +₺'+reward,1.65)}
  driftDistance=streak=0
 }
}
const sharedWheels=new Set(wheelTemplate.children.map(w=>w.geometry))
function discardCar(v){
 scene.remove(v.root)
 v.root.traverse(o=>{
  if(o.isMesh&&o.geometry!==flat&&!sharedWheels.has(o.geometry))o.geometry.dispose()
  if(o.isSprite)o.material.dispose()
 })
}
let preview=null,previewAngle=0
function previewStart(){
 if(preview)discardCar(preview)
 else previewAngle=2.44
 preview=vehicle(20,451,0,garageType,palette[garageCol])
 preview.root.position.y=.096
 if(ride)ride.root.visible=false
 hero.root.visible=false
}
function previewDraw(dt){
 previewAngle+=dt*.28
 preview.root.rotation.y=previewAngle
 let span=clamp(innerWidth/innerHeight,1,2.4)
 camera.fov=36;camera.updateProjectionMatrix()
 camera.position.set(9.4,2.58,451)
 camera.lookAt(20,.59,451-1.32*span)
 renderWorld()
}
function previewEnd(){
 if(!preview)return
 discardCar(preview);preview=null
 if(ride)ride.root.visible=true
 hero.root.visible=!ride
 cameraTick(1)
}

function startSprint(){
 if(!ride)board(addCar(502,600,0,progress.type,palette[progress.col]))
 ride.speed=ride.yaw=ride.steer=ride.slide=0
 ride.p.set(502,0,600);yaw=0;pitch=-.14;orbit=0
 customPin=null;sprint={index:0,time:-3}
 rings.forEach(g=>g.visible=false)
 toast('Körfez Sprint • 3 saniye sonra başlıyor',2.7)
}
function cancelSprint(){
 if(!sprint)return
 sprint=null;gate.visible=false;customPin=null
 if(stage===3){timer=-1;checkpoint=0}
}

function personClearance(p,v){
 let x=p.x-v.p.x,z=p.z-v.p.z
 let side=abs(x*cos(v.yaw)-z*sin(v.yaw))-(v.plane?.68:1.02)
 let front=abs(x*sin(v.yaw)+z*cos(v.yaw))-(v.plane?3.6:2.31)
 return max(side,front)
}
function carsOverlap(v,o){
 let dx=v.p.x-o.p.x,dz=v.p.z-o.p.z
 for(let yaw of [v.yaw,o.yaw]){
  let ca=abs(cos(v.yaw-o.yaw)),sa=abs(sin(v.yaw-o.yaw))
  let side=abs(dx*cos(yaw)-dz*sin(yaw)),front=abs(dx*sin(yaw)+dz*cos(yaw))
  if(side>1.01+ca*1.01+sa*2.29||front>2.29+ca*2.29+sa*1.01)return false
 }
 return true
}
