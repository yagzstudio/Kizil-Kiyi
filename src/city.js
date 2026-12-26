'use strict';
const foundation=solid.clone()
const sceneryCells=new Map()
const blocks=[],walls=[],spots={
 home:{x:-6,z:555,name:'Günbatımı Sahili',icon:'S',col:'#ff8156'},
 garage:{x:20,z:451,name:'Kıyı Garajı',icon:'G',col:'#63ebde'},
 shop:{x:20,z:335,name:'Atlas Tamir',icon:'T',col:'#ff9778'},
 air:{x:-216,z:545,name:'Mercan Havaalanı',icon:'✈',col:'#e5f4ff'},
 park:{x:300,z:248,name:'Palmiye Parkı',icon:'P',col:'#a4e694'},
 port:{x:502,z:600,name:'Doğu Limanı',icon:'L',col:'#f4d879'}
}
let asphalt,paving,grass,sand,facades=[],spinner
const lamps=[],island=[[-23,624,-23,624],[-282,-170,-26,646],[-170,-23,189,211],[-170,-23,489,511],[386,621,622,684]]
const laneDist=n=>abs(n-Math.round(n/100)*100)
function land(x,z,r=0){
 return island.some(([l,u,b,t],i)=>x>=l+(i===2||i===3?-r:r)&&x<=u+(i===2||i===3?r:-r)&&z>=b+(i===4?-r:r)&&z<=t-r)
}
function wall(x,z,w,d,h){let box=new T.Box3(vec(x-w/2,-2,z-d/2),vec(x+w/2,h,z+d/2));walls.push(box);return box}
function terrainMat(base,strength,size,tiles=false){
 let tex=canvasTex(512,512,(ctx,w,h)=>{
  ctx.fillStyle=base;ctx.fillRect(0,0,w,h)
  let a=ctx.getImageData(0,0,w,h)
  for(let i=0;i<a.data.length;i+=4){let n=rand(-strength,strength);for(let j=0;j<3;j++)a.data[i+j]+=n}
  ctx.putImageData(a,0,0)
  for(let i=0;i<1100;i++){ctx.fillStyle=i%2?'#fff1':'#10091a10';ctx.fillRect(rand(0,w),rand(0,h),rand(1,9),rand(1,5))}
  if(tiles){ctx.strokeStyle='#22152855';ctx.lineWidth=1.4
   for(let i=0;i<w;i+=128)for(let j=0;j<h;j+=128)ctx.strokeRect(i,j,128,128)}
 })
 tex.repeat.set(1/size,1/size)
 return new T.MeshLambertMaterial({map:tex,vertexColors:true})
}
function surface(b,m,x,z,w,d,y=0,c=0xffffff){
 b.shape(flat,c,x,y,z,w,d,1,-pi/2,0,0,m,w,d)
}
function facade(base,glass,rail,wide){
 let tex=canvasTex(512,512,(ctx,w,h)=>{
  let n=wide?4:8,step=w/n
  ctx.fillStyle=base;ctx.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=64){
   ctx.fillStyle='#10122245';ctx.fillRect(0,y,w,8)
   for(let x=0;x<w;x+=step){
    let light=rand()>.79,g=ctx.createLinearGradient(0,y+10,0,y+55)
    g.addColorStop(0,light?pick(['#ffe3a3','#ffb171','#ffe8d4']):glass)
    g.addColorStop(1,light?'#c77c52':'#22313e')
    let f=wide?5:9
    ctx.fillStyle='#0c1c27';ctx.fillRect(x+f-2,y+8,step-2*f+4,46)
    ctx.fillStyle=g;ctx.fillRect(x+f,y+10,step-2*f,42)
    ctx.fillStyle=pick(['#ffe7c523','#fff2','#090e1b4a','#ffffff0a'])
    ctx.fillRect(x+f,y+10,step-2*f,42)
    ctx.fillStyle='#182435';ctx.fillRect(x+step/2,y+10,2,42)
    if(rand()<.34){ctx.fillStyle='#dad4c7a1';ctx.fillRect(x+f,y+10,step-2*f,rand(5,22))}
   }
   if(rail){ctx.fillStyle='#1a253c99';ctx.fillRect(0,y+42,w,16);ctx.fillStyle=base;ctx.fillRect(0,y+40,w,2);ctx.fillRect(0,y+58,w,6)}
  }
 })
 let mat=new T.MeshLambertMaterial({map:tex,vertexColors:true})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.night=night
  shader.fragmentShader='uniform float night;\n'+shader.fragmentShader.replace('#include <output_fragment>',`
   float windowLight=smoothstep(.13,.27,diffuseColor.r-diffuseColor.b);
   outgoingLight+=diffuseColor.rgb*vec3(1.,.76,.51)*night*windowLight;
   #include <output_fragment>
  `)
 }
 return mat
}
const signs=new Map()
function sign(b,text,x,y,z,w,h,ry=0,bg='#15293a',fg='#ffe4b3'){
 let key=text+bg+fg
 if(!signs.has(key)){
  let tex=canvasTex(512,112,(c,W,H)=>{
   c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(6,6,W-12,H-12)
   c.font='900 italic 65px Bahnschrift, Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;c.fillText(text,W/2,H/2+4,W-36)
  })
  signs.set(key,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
 }
 b.shape(flat,0xffffff,x,y,z,w,h,1,0,ry,0,signs.get(key))
}
function frond(){
 let g=new T.BufferGeometry(),pos=[],uv=[],idx=[]
 for(let j=0;j<=12;j++){
  let t=j/12,w=.21*Math.pow(sin(t*pi),.64),y=1.68*t-2.13*t*t
  pos.push(-w,y-w*.68,t,0,y,t,w,y-w*.68,t);uv.push(0,t,.5,t,1,t)
  if(j)for(let i=0;i<2;i++){let k=3*j+i;idx.push(k-3,k,k+1,k-3,k+1,k-2)}
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
const leaf=frond(),foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.37,map:canvasTex(128,384,c=>{
 c.fillStyle='#f1e9b8';c.fillRect(61,0,6,384)
 for(let j=-25;j<400;j+=7)for(let side of [-1,1]){
  c.fillStyle=['#ffffe4','#f0f5de','#c4ddb6'][Math.abs(j)%3]
  let x=64+side*(64+12*sin(j*2.412)),y=j-40-14*cos(j)
  c.beginPath();c.moveTo(64,j);c.quadraticCurveTo(x,j-10,x,y);c.quadraticCurveTo((x+64)*.5,j-4,64,j+9);c.fill()
 }
})})
function palm(b,x,z,h=rand(6,11)){
 addObstacle(x,z,.23)
 let dx=rand(-.9,.9),dz=rand(-.9,.9)
 b.beam(0x70503e,vec(x,0,z),vec(x+dx,h,z+dz),.25,solid,8,.54)
 b.tube(0x52372f,x,.55,z,.30,1.1,0,0,0,solid,8,.72)
 for(let j=1;j<h;j+=.55)b.tube(0x533d31,x+dx*j/h,j,z+dz*j/h,.271-.108*j/h,.079,0,0,0,solid,8,.92)
 for(let j=0;j<13;j++){
  let l=rand(2.57,4.3)
  b.shape(leaf,pick([0x224736,0x345d3f,0x567436,0x446731]),x+dx,h,z+dz,l,l,l,rand(-.88,.32),j*2.4,rand(-.35,.35),foliage)
 }
}
function lamp(b,x,z,s=1){
 addObstacle(x,z,.11)
 b.tube(0x24313a,x,3.55,z,.083,7.1,0,0,0,solid,7,.69)
 b.tube(0x36414b,x,.45,z,.17,.9)
 b.beam(0x434c56,vec(x,7,z),vec(x+s*1.65,7.55,z),.07)
 b.box(0x263240,x+2*s,7.55,z,1.1,.19,.41).box(0xffdd9b,x+2*s,7.45,z,.96,.05,.35,0,0,0,lit)
 lamps.push([x+2*s,7.43,z])
}
function cityBlock(ix,iz){
 const x=ix*100+50,z=iz*100+50,b=new Batch(),park=(ix===3&&iz===2)||(ix===1&&iz===4)||(ix===4&&iz===0)
 const radius=hypot(ix-2,iz-2)
 blocks.push({x,z,park})
 surface(b,paving,x,z,82,82,.065)
 b.box(0xc0b8ae,x,.017,z,82,.09,82)
 if(park){
  surface(b,grass,x,z,71,71,.09);surface(b,paving,x,z,71,5,.1);surface(b,paving,x,z,5,71,.101)
  for(let i=0;i<25;i++){
   let a=rand(0,tau),r=rand(10,35),X=x+r*cos(a),Z=z+r*sin(a)
   if(i%3===0)palm(b,X,Z)
   else{
    b.tube(0x443831,X,2,Z,.25,4)
    b.shape(new T.DodecahedronGeometry(1,0),pick([0x486834,0x326149,0x6d8237]),X,4.4,Z,3,rand(2,4),3)
   }
  }
  b.tube(0xded3bd,x,.38,z,6,.6,0,0,0,solid,32);b.tube(0x6bb9c7,x,.7,z,5.63,.08,0,0,0,lit,32)
  b.tube(0xffebcf,x,2,z,.4,3);b.tube(0xffeacf,x,3.45,z,1.5,.3);wall(x,z,10,10,1)
 }else{
  for(let sx of [-1,1])for(let sz of [-1,1]){
   let X=x+sx*18,Z=z+sz*18
   if(ix===0&&sx===-1&&(iz===3||iz===4)){
    if((iz===4&&sz===1)||(iz===3&&sz===-1))continue
    depot(b,iz===4);continue
   }
   let w=pick([24,26,30,32]),d=pick([26,30,32])
   let floors=Math.round(rand(3,8)+max(0,2.9-radius)*rand(0,8))
   if(ix===0&&iz>=3)floors=pick([3,4,5])
   if(ix===2&&iz===2&&sx===-1)floors=sz===1?34:27
   let h=3.4*floors
   wall(X,Z,w,d,h+3.9)
   b.box(0x293e48,X,1.95,Z,w,3.8,d)
   b.box(pick([0xffffff,0xf0e4db,0xd7dee9]),X,3.8+h/2,Z,w,h,d,0,0,0,pick(facades),w/20,floors/8)
   b.box(0xc5bcb5,X,3.7,Z,w+1,.55,d+1)
   b.box(0xc5bcb5,X,h+3.85,Z,w+.65,.46,d+.65)
   b.box(0x909296,X,h+5,Z,w*.45,2.2,d*.44)
   if(h>47){b.tube(0x58575e,X,h+10,Z,.18,12);b.ball(0xff3a22,X,h+16,Z,.32,.32,.32,0,0,0,lit)}
   if(rand()<.42)for(let j=2;j<floors;j+=3)b.box(0xbab9b4,X,3.7+j*3.4,Z,w+.8,.34,d+.8)
   for(let k=-2;k<=2;k++){
    b.box(0xcccbc7,X+sx*w/2,1.8,Z+k*d/5,.55,3.6,.55);b.box(0xcccbc7,X+k*w/5,1.8,Z+sz*d/2,.55,3.6,.55)
   }
   if(ix===0||rand()<.31){
    let side=X+sx*(w/2+.3),c=pick([0xae4331,0x148c91,0xe39b49,0x283146])
    b.box(c,side,3.25,Z,2,.19,d*.82,0,0,-sx*.24)
    sign(b,pick(['MERCAN','LODOS','RİVA HOTEL','KORAL','PİLOT 94','MİRA','PALMİYE','KIYI FM','YELKEN']),side+sx*.25,5.4,Z,10,2.1,sx*pi/2,pick(['#b73324','#12494e','#1c2534']),'#fff4cc')
   }
  }
 }
 for(let i of [-1,1]){
  for(let j of [-26,0,26])if(ix!==0||i>0||iz<3||iz>4)palm(b,x+i*38,z+j)
  lamp(b,x+i*40,z+i*13,-i)
  b.box(0x263746,x+i*40,2.3,z+39,.13,4.6,.13)
  b.box(0x1c2c38,x+i*40,4.28,z+39,.56,1.35,.45)
  for(let k=-1;k<=1;k++)b.box(k===-1?0x6cffa9:0x321e28,x+i*40,4.28+k*.39,z+39.24,.29,.28,.06,0,0,0,lit)
 }
 b.finish()
}
function depot(b,garage){
 let z=garage?451:335,c=garage?0x30e9d4:0xff6734
 surface(b,asphalt,32,z,44,46,.076)
 b.box(0x27343d,35,3,z,2,6,30);wall(35,z,2,30,6)
 b.box(0x303740,25,6,z,23,.62,31);b.box(c,13.45,5.95,z,.18,.26,31,0,0,0,lit)
 for(let s of [-1,1]){
  b.box(0x34434f,25,2.9,z+s*14,21,5.8,1);wall(25,z+s*14,21,1,6)
  for(let t of [-1,1]){
   b.box(0x56616c,33.7,2.1,z+s*6+t*3,1,4.1,5.9)
   b.box(c,33.1,2.7,z+s*6+t*3,.2,.23,5.8,0,0,0,lit)
  }
  b.box(c,15,2.8,z+s*13,.5,5.6,.55,0,0,0,lit)
  b.box(c,20,.103,z+s*5,19,.01,.14,0,0,0,lit)
 }
 sign(b,garage?'KIYI GARAJI':'ATLAS TAMİR',13.31,7.55,z,15,3.4,-pi/2,'#10202e',garage?'#76ffed':'#ff7849')
 b.tube(c,20,.09,z,4,.018,0,0,0,lit,36)
 b.tube(0x38434c,20,.105,z,3.76,.016,0,0,0,solid,36)
 workshop(b,z,c,garage)
}
function roads(){
 let b=new Batch()
 surface(b,asphalt,300,300,632,632)
 for(let i=0;i<=6;i++){
  let k=i*100
  for(let j=0;j<6;j++){
   let a=j*100+50
   for(let s of [-1,1]){
    b.box(0xeabe74,k+s*.15,.012,a,.09,.012,79)
    b.box(0xeabe74,a,.012,k+s*.15,79,.012,.09)
    b.box(0xe3ded3,k+s*8.15,.013,a,.13,.012,79)
    b.box(0xe3ded3,a,.013,k+s*8.15,79,.012,.13)
    for(let t=-34;t<=34;t+=8){
     b.box(0xd5d3c8,k+s*4.1,.013,a+t,.12,.01,3.5)
     b.box(0xd5d3c8,a+t,.013,k+s*4.1,3.5,.01,.12)
    }
    for(let t=-7;t<8;t+=1.45){
     b.box(0xd9d8ce,k+t,.014,a+s*38.7,.62,.012,2.8)
     b.box(0xd9d8ce,a+s*38.7,.014,k+t,2.8,.012,.62)
    }
   }
  }
 }
 for(let [l,u,f,t] of island)b.box(0x887c74,(l+u)/2,-2,(t+f)/2,u-l,3.94,t-f,0,0,0,foundation)
 surface(b,paving,-15,300,13,646,.06);surface(b,sand,616,300,16,647,.022)
 surface(b,sand,300,-19,632,8,.028);surface(b,paving,300,619,632,10,.03)
 for(let z=-10;z<622;z+=18){
  if(abs(z-200)<15||abs(z-500)<15)continue
  palm(b,-14,z);lamp(b,-9.5,z+2)
  b.box(0xbcb5ae,-22,.34,z,1,.7,18)
  for(let dz of [-.96,0,.96])addObstacle(-18,z+dz,.49,.86)
  b.box(0x6c4837,-18,.57,z,1,.15,2.9);b.box(0x6c4837,-18.5,.96,z,.12,.72,2.9)
  for(let s of [-1,1])b.box(0x282e38,-18,.29,z+s,.65,.56,.13)
 }
 b.finish()
}
function airport(){
 let b=new Batch()
 surface(b,grass,-226,310,112,672);surface(b,asphalt,-216,310,38,646,.03)
 for(let z of [200,500]){
  surface(b,asphalt,-106,z,185,21,.07)
  for(let s of [-1,1]){
   b.box(0xc9b6a1,-101,.51,z+s*10,156,1,1)
   b.box(0xf4e9cf,-101,.09,z+s*8,156,.02,.22)
   for(let i=-156;i<-25;i+=23){
    b.tube(0x525360,i,2.8,z+s*10,.09,5.6);b.ball(0xffd5a3,i,5.6,z+s*10,.22,.3,.22,0,0,0,lit)
   }
  }
  for(let i=-194;i<-10;i+=8)b.box(0xffcc7c,i,.09,z,4,.02,.2)
 }
 for(let i=0;i<620;i+=16){
  b.box(0xffffff,-216,.05,i,.34,.01,8)
  for(let s of [-1,1])b.box(0x8afaff,-216+s*18,.19,i,.38,.22,.38,0,0,0,lit)
 }
 for(let s of [-1,1]){
  b.box(0xffffff,-216+s*16,.05,310,.24,.012,630)
  for(let i=1;i<=5;i++)for(let z of [18,600])b.box(0xffffff,-216+s*i*2.6,.053,z,1.55,.02,19)
 }
 for(let z of [420,530,80]){
  surface(b,asphalt,-252,z,52,62,.028)
  b.box(0x899297,-260,5,z,32,10,52);b.box(0xc4caca,-260,10,z,34,1.5,54)
  b.box(0x36424c,-243.8,4.1,z,.5,8.2,44);wall(-260,z,32,52,11)
  sign(b,'MERCAN AIR',-243.4,9,z,16,3,pi/2)
 }
 b.tube(0xffffff,-263,14,300,4,28);b.tube(0x28445b,-263,29,300,7,5,0,0,0,solid,10,1.25)
 b.tube(0xff6941,-263,32,300,9,1);wall(-263,300,10,10,33)
 b.finish()
}
function scenery(){
 let b=new Batch()
 for(let j=0;j<65;j++){
  let a=tau*j/65,r=rand(1240,1380),h=rand(85,195)
  b.shape(new T.DodecahedronGeometry(1,2),pick([0x625b75,0x726980,0x615970]),250+r*sin(a),-30,300+r*cos(a),rand(140,280),h,185,0,a,0)
 }
 for(let j=0;j<24;j++){
  let x=rand(-158,-58),z=rand(0,630);if(abs(z-200)<25||abs(z-500)<25)continue
  b.ball(0xe8ddce,x,-1.42,z,1.3,.94,4);b.tube(0x4c4341,x,3.75,z,.064,10)
  b.shape(new T.ConeGeometry(1,1,3),pick([0xfff6da,0xf56642,0x418a96]),x,4,z+1,1.3,8,2.2)
 }
 b.finish(false)
 let w=new Batch();spinner=group(scene,350,26,259)
 let r=new Batch(spinner)
 r.shape(new T.TorusGeometry(22,.25,6,72),0xff7247,0,0,0,1,1,1,0,0,0,lit)
 for(let j=0;j<20;j++){
  let a=j*pi/10
  r.beam(0xffefdb,vec(),vec(cos(a)*22,sin(a)*22,0),.08)
  r.ball(j%2?0xff6434:0xffd397,cos(a)*22,sin(a)*22,0,1.25,1.25,1.35)
 }
 for(let s of [-1,1])w.beam(0xe7e1d1,vec(350+s*10,0,259),vec(350,26,259),.71)
 w.finish();r.finish()
}
function makeCity(){
 asphalt=terrainMat('#414455',19,8);paving=terrainMat('#afa79e',14,5,true);grass=terrainMat('#718151',27,5);sand=terrainMat('#dfbe92',20,7)
 facades=[facade('#b3b4ae','#578195',true,true),facade('#ead4b4','#36566a',false,false),facade('#344756','#76a2b7',false,true),facade('#d9957a','#544551',true,false),facade('#263949','#658796',false,false),facade('#dfd0b9','#718791',true,true)]
 roads();airport()
 for(let i=0;i<6;i++)for(let j=0;j<6;j++)cityBlock(i,j)
 scenery();docks()
}

function docks(){
 let b=new Batch()
 surface(b,asphalt,503.5,653,235,62,.038)
 for(let x of [405,472,575]){
  for(let side of [-1,1]){
   b.box(0xe3673d,x+side*6.5,11.5,661,1.47,23,2.22)
   wall(x+side*6.5,661,1.51,2.31,23)
   b.box(0xffbb55,x+side*6.5,23,670,1.41,1.56,65)
   for(let s of [-1,1])b.beam(0xd45835,vec(x+side*6.5,32,653),vec(x+side*6.5,23.2,670+s*29),.21)
   b.box(0xffb359,x+side*6.5,27,653,.66,10,.91)
  }
  b.box(0xee8a4a,x,23.5,661,15,1.22,2);b.box(0xeab953,x,31.8,653,14,1,1.2)
  b.box(0x274459,x,21,661,4,3.5,3.1)
  b.tube(black,x,17.5,683,.093,11)
  b.box(0xe86427,x,12.2,683,8,.74,1.4)
 }
 for(let i=0;i<13;i++){
  let x=399+i*16
  if(abs(x-500)<19)continue
  let n=pick([1,2,2,3])
  wall(x,635,13,5.5,n*3.1)
  for(let k=0;k<n;k++){
   let col=pick([0x217177,0xb74127,0x2a5269,0x918245,0x774337])
   b.box(col,x,1.55+3.1*k,635,13,3.03,5.5)
   for(let j=-6;j<=6;j+=.6)b.box(col,x+j,1.55+3.1*k,635,.11,2.87,5.68)
  }
 }
 for(let s of [-1,1]){
  b.box(0x152432,502+s*10,4.2,610,.51,8.4,.45)
  b.box(0xffac44,502+s*10.1,4.2,609.69,.11,8.4,.09,0,0,0,lit)
 }
 sign(b,'KÖRFEZ SPRINT',502,8,610,21,3,pi,'#152336','#ffbd4e')
 b.shape(new T.TorusGeometry(8,.13,6,48),0xffb843,502,.168,600,1,1,1,pi/2,0,0,lit)
 b.finish()
}

function addObstacle(x,z,r,h=7){
 // Store barriers in the small cells that a moving car can reach.
 const X=Math.floor(x/12),Z=Math.floor(z/12)
 for(let i=X-1;i<=X+1;i++)for(let k=Z-1;k<=Z+1;k++){
  let key=i*1024+k
  if(!sceneryCells.has(key))sceneryCells.set(key,[])
  sceneryCells.get(key).push({x,z,r,h})
 }
}
function hitsScenery(p,r){
 const list=sceneryCells.get(Math.floor(p.x/12)*1024+Math.floor(p.z/12))
 if(list)for(let b of list)if(p.y<b.h&&(p.x-b.x)**2+(p.z-b.z)**2<(r+b.r)**2)return true
 return false
}

function workshop(b,z,c,garage){
 const iron=0x1f2c38,steelBlue=0x506072,white=0xfbf0cc
 for(let k=-2;k<=2;k++){
  let Z=z+k*5.15
  b.box(iron,33,2.78,Z,.2,5.56,.36)
  for(let j=0;j<5;j++)b.box(c,32.88,.26+.26*j,Z,.04,.103,.36,0,0,0,lit)
  b.box(0x161e27,33.055,2.32,Z+2.6,.16,4.4,4.75)
  for(let j=0;j<11;j++)b.box(0x384750,32.944,.24+j*.394,Z+2.6,.09,.37,4.61)
  b.box(c,32.865,3.32,Z+2.6,.032,.139,4.62,0,0,0,lit)
 }
 for(let x of [16,21,26,31]){
  b.box(0x111d23,x,5.47,z,.16,.4,28)
  for(let s of [-1,1]){
   b.box(iron,x,5.215,z+s*6,.64,.16,7.52)
   b.box(white,x,5.1,z+s*6,.53,.055,7.42,0,0,0,lit)
   b.box(steelBlue,x,2.8,z+s*13.45,.27,5.55,.24)
   b.box(c,x,2.8,z+s*13.29,.083,4.8,.071,0,0,0,lit)
  }
 }
 sign(b,garage?'K I Y I   /   9 4':'ATLAS  •  SERVİS',32.66,4.37,z,8,1.6,-pi/2,'#0d1a24',garage?'#7fffdc':'#ff9a55')
 for(let side of [-1,1]){
  let Z=z+side*9.2
  if(garage){
   b.box(iron,29,.22,Z,5,.29,6)
   b.box(c,26.49,.214,Z,.06,.062,6,0,0,0,lit)
   for(let k=-1;k<=1;k++){
    b.tube(black,28,1.18,Z+k*1.73,.709,.37,0,0,pi/2,solid,28)
    b.tube(steelBlue,28,1.18,Z+k*1.73,.478,.385,0,0,pi/2,solid,28)
    for(let j=0;j<k+5;j++)b.box(steel,27.79,1.18,Z+k*1.73,.059,.946,.094,j*pi/(k+5))
    b.tube(iron,27.77,1.18,Z+k*1.73,.113,.068,0,0,pi/2)
   }
   wall(29,Z,5,6,1.92)
  }else{
   for(let k=0;k<3;k++)for(let j=0;j<5-k%2;j++)b.tube(rubber,26,.3+j*.37,Z+side*(k-1)*1.28,.587,.36,0,0,0,solid,18)
   b.box(0xb72f24,29,1.07,Z,1.6,1.93,5.22);b.box(steel,29,2.05,Z,1.8,.14,5.43)
   for(let k=-1;k<=1;k++)for(let j=0;j<5;j++){
    b.box(0x891f1a,28.17,.364+j*.368,Z+k*1.68,.044,.32,1.62)
    b.box(steel,28.127,.435+j*.368,Z+k*1.68,.06,.048,1.08)
   }
   wall(27.5,Z,5,5.5,2.14)
  }
 }
 if(!garage){
  for(let s of [-1,1]){
   b.box(0xca4829,24.8,2.18,z+s*4.88,.57,4.2,.64)
   b.box(steelBlue,24.72,2.18,z+s*4.51,.32,3.77,.16)
   b.box(iron,24.77,.28,z+s*4,.34,.29,1.7)
   wall(24.8,z+s*4.88,.6,.67,4.28)
  }
  b.box(0xd54824,24.8,4.29,z,.56,.44,10.45)
  b.box(white,24.476,4.32,z,.071,.102,8,0,0,0,lit)
 }
}
