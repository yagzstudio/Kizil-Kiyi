'use strict';
const icon=name=>'<svg><use href="#'+name+'"/></svg>'
const money=n=>'₺'+Math.round(n).toLocaleString('tr-TR')
let panel='',fromHome=false,locked=false,selected=0,wheelX=0,wheelY=0,lastFrame=0,starting=false
let panelNode=$('panel'),garageType=progress.type,garageCol=progress.col
function syncOptions(){
 $('soundBtn').innerHTML=icon(options.mute?'mute':'sound')
 $('radio').classList.toggle('paused',!options.music||options.mute)
 $('radio').title=options.music?'Radyoyu kapat':'Radyoyu aç'
 sound.sync();save()
}
function toggleRadio(){sound.init();options.music=!options.music;if(options.music)options.mute=false;syncOptions();if(mode==='play')toast(options.music?'Kıyı FM • 98.4':'Radyo kapalı',1.3)}
function requestMouse(){
 if(document.pointerLockElement||!$('view').requestPointerLock)return
 try{$('view').requestPointerLock()?.catch(()=>{})}catch{}
}
function clearControls(){
 keys.clear();mouseDown=aiming=false
}
function unlock(){if(document.pointerLockElement)document.exitPointerLock()}
function startGame(){
 if(starting||mode!=='home')return
 starting=true;sound.init();sound.effect('click');$('fade').style.opacity=1;requestMouse()
 setTimeout(()=>{
  try {
   let continuing=ready
   if(!ready)createWorld()
   $('home').hidden=true;clearControls();mode='intro';intro=0;$('cinema').hidden=false
   if(!continuing&&stage>=4&&stage<=6){
    recover('air')
    if(stage===6){stage=progress.stage=5;save()}
   }
   if(continuing||stage>=4&&stage<=5)skipIntro()
   simulate(.016);renderWorld();lastFrame=performance.now()
  }catch(e){
   console.error(e.stack);unlock();mode='home';$('home').hidden=false
   openPanel('error')
  }finally{starting=false;$('fade').style.opacity=0}
 },450)
}
function resume(){
 previewEnd();$('overlay').classList.remove('showroom');panel='';$('overlay').hidden=true;clearControls()
 if(fromHome){mode='home';return}
 mode='play';$('hud').hidden=false;lastFrame=performance.now();requestMouse();focus()
}
function goBack(){
 if(['controls','settings'].includes(panel)&&!fromHome)openPanel('pause')
 else resume()
}
function openPanel(name){
 if(mode==='wheel')$('wheel').hidden=true
 if(mode!=='panel')fromHome=mode==='home'
 mode='panel';panel=name;clearControls();unlock()
 $('overlay').hidden=false;$('hud').hidden=true
 $('overlay').classList.toggle('showroom',name==='garage')
 panelNode.className=['map','controls'].includes(name)?'wide':''
 let rows='',title='',back='Geri',buttons=[]
 const btn=(label,action,extra='',primary=false)=>{
  const n=buttons.push(action)-1
  return '<button '+(primary?'class="primary"':'')+' data-act="'+n+'">'+label+(extra?'<small>'+extra+'</small>':'')+'</button>'
 }
 function table(title,pairs){return '<div><h3>'+title+'</h3>'+pairs.map(([k,v])=>'<div class="row"><kbd>'+k+'</kbd><span>'+v+'</span></div>').join('')+'</div>'}
 if(name==='pause'){
  title='Oyun duraklatıldı'
  rows=btn(icon('play')+' DEVAM ET',resume,'',true)+btn(icon('map')+'Şehir haritası',()=>openPanel('map'),'M')+btn(icon('keys')+'Kontroller',()=>openPanel('controls'))+btn(icon('sliders')+'Ayarlar',()=>openPanel('settings'))+btn('Sahile dön',()=>{recover();resume()})+btn('Ana menü',()=>{
   $('overlay').hidden=true;$('home').hidden=false;mode='home';panel='';$('startLabel').textContent='DEVAM ET';save()
  })
  if(sprint)rows=btn('Sprinti iptal et',()=>{cancelSprint();resume()})+rows
  back=''
 }else if(name==='controls'){
  title='Kontroller'
  rows='<div class="grid">'+table('Yaya',[['W A S D','Hareket'],['SHIFT','Koş'],['BOŞLUK','Zıpla'],['FARE','Kamerayı döndür'],['SOL TIK','Yumruk / ateş'],['SAĞ TIK','Nişan al'],['TAB','Basılı tut, silah seç'],['1 – 4','Hızlı silah seçimi'],['R','Şarjör değiştir'],['F','Araca bin / in']])+table('Araç ve uçuş',[['W / S','Gaz / fren ve geri vites'],['A / D','Direksiyon / uçakta dönüş'],['BOŞLUK','El freni / uçakta yüksel'],['↑ / ↓','Uçakta yüksel / alçal'],['E','Garaj / bakım / araca bin'],['C','Kamera mesafesi'],['H','Uçakta iniş yardımı'],['M','Harita ve hızlı ulaşım'],['B','Radyo'],['N','Gün batımı / gece / yağmur'],['P / ESC','Duraklat']])+'</div>'
 }else if(name==='settings'){
  title='Ayarlar'
  rows='<label class="row">Ana ses<input id="vol" type="range" min="0" max="1" step=".01" value="'+options.volume+'"></label><label class="row">Fare hassasiyeti<input id="sense" type="range" min=".25" max="2" step=".05" value="'+options.look+'"></label><label class="row">Görüntü kalitesi<select id="quality"><option>Performans</option><option>Dengeli</option><option>Yüksek</option></select></label>'+
   btn('Kıyı FM',()=>{toggleRadio();openPanel(name)},options.music?'Açık':'Kapalı')+btn('Dikey kamerayı ters çevir',()=>{options.invert=!options.invert;syncOptions();openPanel(name)},options.invert?'Açık':'Kapalı')+btn('Tam ekran',fullscreen,icon('full'))
 }else if(name==='map'){
  title='Mercan Körfezi'
  rows='<div class="grid"><canvas id="citymap" width="760" height="710"></canvas><div><h3>Hızlı ulaşım</h3>'
  for(let [k,s] of Object.entries(spots)){
   rows+=btn('<span style="color:'+s.col+'">'+s.icon+'</span> '+(k==='port'?'Doğu Limanı • Sprint':s.name),()=>{
    if(heat>0){$('mapmsg').textContent='Takip bitene kadar hızlı ulaşım kapalı.';return}
    recover(k);resume()
   },Math.round(dist(s,pos()))+' m')
  }
  rows+='</div></div><p id="mapmsg">Konum işaretlemek için haritaya tıkla. Hızlı ulaşımda aracın geride kalır ve etkin parkur başa döner.</p>'
  if(customPin)rows+=btn('İşareti kaldır',()=>{customPin=null;resume()})
  back='Oyuna dön'
 }else if(name==='port'){
  title='Körfez Sprint'
  rows='<p>Doğu Limanı’ndan kalk, sekiz geçiş noktasını takip et ve limana dön. Araçsız geldiysen garajdaki otomobilinle başlarsın.</p>'+
   table('Tur ödülleri',[['95 sn','Altın • ₺2.200'],['135 sn','Gümüş • ₺1.400'],['Finiş','Bronz • ₺850']])+
   '<p>'+(progress.lap?'Kişisel rekorun '+progress.lap+' sn. ':'')+'Araçtan inmek veya hızlı ulaşım turu iptal eder.</p>'+
   btn('TURU BAŞLAT',()=>{startSprint();resume()},'',true)
 }else if(name==='garage'){
  title='Kıyı Garajı';previewStart()
  rows='<p>Bir otomobil ve boya seç. Seçimin garajda saklanır.</p>'
  fleet.slice(0,3).forEach((s,i)=>{rows+=btn((garageType===i?'●  ':'○  ')+s.name,()=>{garageType=i;openPanel(name)},Math.round(s.max*3.6)+' km/sa')})
  rows+='<div style="display:flex;gap:12px;padding:18px 0">'+palette.map((c,i)=>btn('<span style="display:block;background:#'+c.toString(16).padStart(6,'0')+';width:100%;height:32px;outline:'+(i===garageCol?'3px solid white':'none')+'"></span>',()=>{garageCol=i;openPanel(name)})).join('')+'</div>'
  rows+=btn('ARACI ÇIKAR',()=>{garage(garageType,garageCol);resume()},'',true)
 }else if(name==='shop'){
  title='Atlas Tamir'
  if(ride){
   let n=ride.wheels.filter(w=>w.flat).length,fee=stage===2?0:Math.ceil((100-ride.hp)*2)+n*65
   rows='<p>'+fleet[ride.type].name+' • Gövde %'+Math.round(ride.hp)+' • '+n+' patlak lastik</p>'
   rows+=btn('TAM BAKIM  '+(fee?money(min(progress.cash,fee)):'• ÜCRETSİZ'),()=>{
    progress.cash=max(0,progress.cash-fee);repair(ride);save();sound.effect('reload')
    if(stage===2)advance(3,450,'Bakım tamam • Teslimat başladı')
    else toast('Gövde ve lastikler yenilendi')
    resume()
   },'',true)
   if(stage===7)rows+=btn('Teslimatı tekrarla',()=>{advance(3,0,'Süre başladı');resume()},progress.best?progress.best+' sn':'')
  }else rows='<p>Otomobilini turuncu alana getir. Aracın içindeyken E’ye bas.</p>'
 }else if(name==='error'){
  title='3B sahne açılamadı'
  rows='<p>Güncel Chrome veya Edge ile donanım hızlandırmayı etkinleştirip sayfayı yenile.</p>'
 }
 panelNode.innerHTML='<div class="eyebrow">KIZIL KIYI &nbsp; / &nbsp; 1994</div><h1>'+title+'</h1>'+rows+(back?btn(icon('back')+back,goBack,'ESC'):'')
 panelNode.querySelectorAll('button').forEach(b=>b.onclick=()=>{sound.init();sound.effect('click');buttons[+b.dataset.act]()})
 if(name==='settings'){
  $('quality').selectedIndex=options.quality
  $('vol').oninput=e=>{options.volume=+e.target.value;options.mute=false;syncOptions()}
  $('sense').oninput=e=>{options.look=+e.target.value;save()}
  $('quality').onchange=e=>{options.quality=e.target.selectedIndex;quality();save()}
 }
 if(name==='map'){
  mapDraw(true)
  $('citymap').onclick=e=>{
   if(sprint){$('mapmsg').textContent='Sprint sırasında yarış rotası gösterilir.';return}
   let r=e.target.getBoundingClientRect()
   customPin={x:170+((e.clientX-r.left)/r.width-.5)*980,z:300+((e.clientY-r.top)/r.height-.5)*980*710/760}
   resume()
  }
 }
}
function wheelView(){
 $('circle').innerHTML=guns.map((g,i)=>'<button class="'+(selected===i?'selected':'')+'" style="left:'+(50+sin(i*pi/2)*37)+'%;top:'+(50-cos(i*pi/2)*37)+'%">'+icon(g.icon)+'<span>'+(i+1)+' • '+g.name+'</span></button>').join('')+
 '<div><strong>'+guns[selected].name+'</strong><small>'+(selected?ammo[selected]+' / '+guns[selected].size:'Yakın dövüş')+'</small><small>TAB’ı bırak</small></div>'
}
function wheelOpen(){
 mode='wheel';selected=weapon;wheelX=wheelY=0;$('wheel').hidden=false;clearControls();wheelView()
}
function wheelClose(){
 mode='play';$('wheel').hidden=true;selectGun(selected);lastFrame=performance.now()
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 else document.documentElement.requestFullscreen?.().catch(()=>{})
}
$('soundBtn').onclick=()=>{sound.init();options.mute=!options.mute;syncOptions();sound.effect('click')}
$('fullBtn').onclick=fullscreen;$('radio').onclick=toggleRadio
$('start').onclick=startGame
for(let k of ['controls','settings'])$(k).onclick=()=>{sound.init();sound.effect('click');openPanel(k)}
document.addEventListener('pointerlockchange',()=>{
 locked=!!document.pointerLockElement
 if(!locked&&['play','wheel'].includes(mode))openPanel('pause')
})
window.addEventListener('blur',()=>{if(['play','wheel'].includes(mode))openPanel('pause');clearControls()})
window.addEventListener('keydown',e=>{
 const code=e.code
 if(['play','wheel','intro'].includes(mode)&&['Tab','Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(code))e.preventDefault()
 if(e.repeat)return
 if(mode==='home'){
  if(code==='Enter'&&document.activeElement.tagName!=='BUTTON')startGame()
  return
 }
 if(mode==='intro'){if(['Enter','Escape','Space'].includes(code))skipIntro();return}
 if(mode==='panel'){
  if(code==='Escape'||(panel==='map'&&code==='KeyM')||(panel==='pause'&&code==='KeyP'))goBack()
  return
 }
 if(mode==='wheel'){
  if(code.startsWith('Digit')&&+code.slice(-1)>=1&&+code.slice(-1)<=4){selected=+code.slice(-1)-1;wheelView()}
  if(code==='Escape')wheelClose()
  return
 }
 keys.add(code)
 if(code==='Escape'||code==='KeyP'){openPanel('pause');return}
 if(code==='KeyM'){openPanel('map');return}
 if(code==='KeyB')toggleRadio()
 if(code==='KeyN')changeWeather()
 if(code==='KeyH'&&ride?.plane)assistLanding(ride)
 if(code==='KeyC')viewIndex=(viewIndex+1)%3
 if(code==='KeyF'||code==='KeyE'){interact(code);return}
 if(!ride){
  if(code==='Tab')wheelOpen()
  if(code==='KeyR')reloadGun()
  if(/^Digit[1-4]$/.test(code))selectGun(+code.slice(-1)-1)
 }
})
window.addEventListener('keyup',e=>{
 keys.delete(e.code)
 if(e.code==='Tab'&&mode==='wheel')wheelClose()
})
window.addEventListener('mousemove',e=>{
 if(mode==='wheel'){
  wheelX=clamp(wheelX+e.movementX,-120,120);wheelY=clamp(wheelY+e.movementY,-120,120)
  if(hypot(wheelX,wheelY)>13){let i=(4+Math.round(atan2(wheelX,-wheelY)*2/pi))%4;if(selected!==i){selected=i;wheelView();sound.effect('click')}}
  return
 }
 if(mode!=='play'||(!locked&&!e.buttons))return
 const sensitivity=options.look*(aiming?.0016:.0032)
 yaw-=e.movementX*sensitivity
 pitch=clamp(pitch-e.movementY*sensitivity*(options.invert?-1:1),-1.12,.8)
 orbit=1.34
})
window.addEventListener('mousedown',e=>{
 if(mode!=='play')return
 if(!locked)requestMouse()
 if(e.button===0){mouseDown=true;fire()}
 if(e.button===2)aiming=true
})
window.addEventListener('mouseup',e=>{if(e.button===0)mouseDown=false;if(e.button===2)aiming=false})
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('wheel',e=>{
 if(mode==='wheel'){selected=(selected+(e.deltaY>0?1:3))%4;wheelView()}
 else if(mode==='play'&&!ride)selectGun((weapon+(e.deltaY>0?1:3))%4)
})

function mapDraw(full=false){
 let canvas=$(full?'citymap':'radar'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 let p=pos(),scale=full?w/980:ride?.plane?.46:ride?1.52:2.3
 let x=full?170:p.x,z=full?300:p.z
 const X=v=>w*.5+(v-x)*scale,Y=v=>h*.5+(v-z)*scale
 ctx.fillStyle='#124354';ctx.fillRect(0,0,w,h)
 function rect(x1,z1,x2,z2,c){
  ctx.fillStyle=c;ctx.fillRect(X(x1),Y(z1),(x2-x1)*scale,(z2-z1)*scale)
 }
 for(let [l,r,a,b] of island)rect(l,a,r,b,'#76828a')
 for(let block of blocks)rect(block.x-40,block.z-40,block.x+40,block.z+40,block.park?'#42785f':'#263947')
 rect(-280,-24,-171,645,'#28434a');rect(-234,-8,-198,630,'#7c8788')
 for(let i=0;i<622;i+=36)rect(-217,i,-215,i+17,'#f5e9cd')
 const pt=mission().pt
 if(pt){
  ctx.strokeStyle='#ffcb68';ctx.lineWidth=full?4:6;ctx.setLineDash([9,6]);ctx.beginPath();ctx.moveTo(X(p.x),Y(p.z));ctx.lineTo(X(pt.x),Y(pt.z));ctx.stroke();ctx.setLineDash([])
 }
 function dot(cx,cy,r,c){ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.fillStyle=c;ctx.fill()}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 21px Arial'
 for(let spot of Object.values(spots)){
  let sx=X(spot.x),sy=Y(spot.z)
  dot(sx,sy,18,'#0a1724');dot(sx,sy,15,spot.col);ctx.fillStyle='#11222a';ctx.fillText(spot.icon,sx,sy)
 }
 if(sprint){
  ctx.beginPath();ctx.moveTo(X(p.x),Y(p.z));for(let i=sprint.index;i<circuit.length;i++)ctx.lineTo(X(circuit[i].x),Y(circuit[i].z));ctx.lineWidth=4;ctx.strokeStyle='#fbc356';ctx.stroke()
 }else if(stage===3)for(let i=checkpoint;i<race.length;i++){
  let pt=race[i];dot(X(pt.x),Y(pt.z),7,'#ffcf60')
 }
 if(!full)for(let v of vehicles)if(v!==ride&&!v.ai&&dist(v.p,p)<200)dot(X(v.p.x),Y(v.p.z),3.4,'#bed3da')
 for(let c of police)dot(X(c.p.x),Y(c.p.z),8,sin(time*11)>0?'#ff4c45':'#3288ff')
 if(pt){
  let dx=X(pt.x)-w/2,dy=Y(pt.z)-h/2,r=max(1,abs(dx)/(w/2-17),abs(dy)/(h/2-17))
  dot(w/2+dx/r,h/2+dy/r,12,'#162338');dot(w/2+dx/r,h/2+dy/r,8,'#ffbf48')
 }
 ctx.save();ctx.translate(X(p.x),Y(p.z));ctx.rotate(-yaw)
 ctx.fillStyle='white';ctx.strokeStyle='#0b1622';ctx.lineWidth=3
 ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(13,13);ctx.lineTo(0,8);ctx.lineTo(-13,13);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
 ctx.fillStyle='#fff';ctx.fillText('K',w-26,27)
}
const html=(id,val)=>{let e=$(id);if(e._val!==val){e.innerHTML=val;e._val=val}}
function hud(){
 let p=pos(),j=mission(),d=j.pt?Math.round(dist(p,j.pt)):0
 html('jobTitle',j.title.toLocaleUpperCase('tr-TR')+(j.pt?' &nbsp; • &nbsp; '+d+' m':''))
 html('objective',j.text);html('subjob',j.hint)
 html('money',money(progress.cash));html('wanted','★'.repeat(Math.ceil(heat)))
 html('weapon',ride?'':icon(guns[weapon].icon)+(weapon?(reload?'Dolduruluyor':ammo[weapon]+' / '+guns[weapon].size):''))
 html('loc',p.x< -160?'Mercan Havaalanı':p.x< -25?'Körfez Köprüsü':p.x<48?'Günbatımı Sahili':p.z>540?'Doğu Limanı':p.x>405?'Yenişehir':'Mercan Merkez')
 $('health').style.setProperty('--pct',health+'%')
 $('stamina').style.setProperty('--pct',stamina+'%')
 $('damage').style.opacity=dead?.86:hurt
 let hint='',speed=''
 const k=v=>'<kbd>'+v+'</kbd>'
 if(ride){
  let n=ride.wheels.filter(w=>w.flat).length
  speed=(ride.plane?'Martı':fleet[ride.type].name)+'<br><b>'+Math.round(abs(ride.speed)*3.6)+'</b> km/sa<small>'+(ride.plane?'İrtifa '+Math.round(p.y)+' m':'Gövde %'+Math.round(ride.hp)+(n?' • '+n+' patlak lastik':''))+'</small>'
  if(ride.plane)hint=k('W')+' Gaz '+k('↑ ↓')+' Yüksel / alçal '+k('A D')+' Dön '+k('S')+' Fren '+k('H')+(ride.assist?' İptal':' İniş')
  else if(abs(ride.speed)<2.8)hint=k('W S')+' Gaz / fren '+k('A D')+' Dön '+k('F')+' İn'
 }else if(nearby)hint=k('F')+' '+(nearby.plane?'Uçağa bin':fleet[nearby.type].name+' aracına bin')
 else if(!weapon&&time<40)hint=k('SHIFT')+' Koş '+k('TAB')+' Silah çarkı '+k('SOL TIK')+' Yumruk'
 if(ride?.assist)hint='Otomatik yaklaşma • '+k('H')+' Manuel uçuş'
 if(station&&!sprint)hint=k('E')+' '+(station==='port'?'Körfez Sprint':spots[station].name)+(ride?' &nbsp; '+k('F')+' İn':'')
 if(ride&&!ride.plane&&streak>0)speed='<em>DRİFT × '+streak+'</em><br>'+speed
 html('speed',speed);html('tip',hint);$('tip').hidden=!hint
 $('reticle').hidden=!!ride||!weapon;$('reticle').className=aiming?'aim':''
 let marker=$('marker');marker.hidden=true
 if(j.pt&&d>6){
  let v=vec(j.pt.x,(j.pt.y||0)+(stage===5&&!customPin?0:3.6),j.pt.z).project(camera)
  if(v.z>0&&v.z<1&&abs(v.x)<.94&&abs(v.y)<.94){
   marker.style.left=(50+50*v.x)+'%';marker.style.top=(50-50*v.y)+'%';marker.textContent=d+' m';marker.hidden=false
   marker.style.setProperty('--rot','45deg')
  }else{
   const a=angle(atan2(p.x-j.pt.x,p.z-j.pt.z)-yaw)
   marker.style.left=(a>0?'5%':'95%');marker.style.top='50%';marker.textContent=d+' m';marker.hidden=false
   marker.style.setProperty('--rot',a>0?'135deg':'-45deg')
  }
 }
 mapDraw()
}
const ash=Array.from({length:55},()=>[rand(),rand(),rand(.3,1.7),rand(.35,1)])
function titleFX(t){
 let c=$('embers'),ctx=c.getContext('2d')
 if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}
 ctx.clearRect(0,0,c.width,c.height)
 for(let [x,y,r,a] of ash){
  let u=(x+t*.000012*a)%1,v=1-(y+t*.000028*r)%1
  ctx.fillStyle='rgba(255,166,94,'+(.24*a*(1+sin(y*78+t*.002)))+')'
  ctx.beginPath();ctx.arc(u*c.width,v*c.height,r,0,tau);ctx.fill()
 }
}
function frame(now){
 requestAnimationFrame(frame)
 let dt=clamp((now-lastFrame)*.001,0,.1);lastFrame=now
 sound.update(abs(ride?.speed||0),ride?.plane,mode==='play'&&!!ride)
 if(mode==='home'){titleFX(now);return}
 if(mode==='panel'&&preview){previewDraw(dt);return}
 if(mode!=='play'&&mode!=='intro')return
 while(dt>.00001){let step=min(dt,1/60);simulate(step);dt-=step}
 renderWorld()
 if(mode==='play')hud()
}
syncOptions();requestAnimationFrame(frame)
