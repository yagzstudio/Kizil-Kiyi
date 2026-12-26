'use strict';
const T=THREE, V=T.Vector3, pi=Math.PI, tau=2*pi, {sin,cos,abs,min,max,sqrt,hypot,atan2}=Math
const clamp=(a,b,c)=>max(b,min(c,a)), mix=(a,b,t)=>a+(b-a)*t, ease=(a,b,t)=>mix(a,b,1-Math.exp(-t))
const angle=a=>atan2(sin(a),cos(a)), turn=(a,b,t)=>a+angle(b-a)*(1-Math.exp(-t))
const $=s=>document.getElementById(s), vec=(x=0,y=0,z=0)=>new V(x,y,z)
let seed=1994
function rand(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return mix(a,b,seed/4294967296)}
const pick=a=>a[Math.floor(rand(0,a.length))]
const scene=new T.Scene(), camera=new T.PerspectiveCamera(65,1,.065,2350)
const sunDir=vec(-.5,.17,-1).normalize(), sun=new T.DirectionalLight(0xffc291,1.83)
let renderer,sky,sea,ambient,renderScale=1
const night={value:0},storm={value:0}
const solid=new T.MeshLambertMaterial({vertexColors:true}),lit=new T.MeshBasicMaterial({vertexColors:true}),paint=new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x99847b})
const cube=new T.BoxGeometry(), unitBall=new T.SphereGeometry(1,12,9), tubeCache={}, colorCache=new Map()
function color(c){
 if(c.isColor)return c
 if(!colorCache.has(c))colorCache.set(c,new T.Color(c))
 return colorCache.get(c)
}
function add(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
const group=(p,x,y,z)=>add(p,new T.Group(),x,y,z)
function mesh(p,geo,mat,x,y,z,shadow=true){
 const obj=add(p,new T.Mesh(geo,mat),x,y,z)
 if(mat!==shadowMat)obj.layers.enable(1);obj.castShadow=shadow;obj.receiveShadow=true;return obj
}
function canvasTex(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h
 fn(c.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex
}
// Bake many different shapes into a single indexed mesh per material and city block.
const mat4=new T.Matrix4(),normalMat=new T.Matrix3(),quat=new T.Quaternion(),rot=new T.Euler(),temp=vec()
class Batch{
 constructor(parent=scene){this.parent=parent;this.data=new Map()}
 shape(g,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,m=solid,u=1,v=1){
  if(!this.data.has(m))this.data.set(m,{p:[],n:[],uv:[],i:[],c:[]})
  let a=this.data.get(m),off=a.p.length/3,co=color(c),att=g.attributes
  mat4.makeRotationFromEuler(rot.set(rx,ry,rz,'YXZ')).scale(temp.set(w,h,d)).setPosition(x,y,z)
  normalMat.getNormalMatrix(mat4)
  for(let j=0;j<att.position.count;j++){
   temp.fromBufferAttribute(att.position,j).applyMatrix4(mat4);a.p.push(temp.x,temp.y,temp.z)
   temp.fromBufferAttribute(att.normal,j).applyNormalMatrix(normalMat);a.n.push(temp.x,temp.y,temp.z)
   a.c.push(co.r,co.g,co.b);a.uv.push(att.uv.getX(j)*u,att.uv.getY(j)*v)
  }
  if(g.index)for(let i of g.index.array)a.i.push(off+i)
  else for(let i=0;i<att.position.count;i++)a.i.push(off+i)
  return this
 }
 box(c,x,y,z,w,h,d,...args){return this.shape(cube,c,x,y,z,w,h,d,...args)}
 ball(c,x,y,z,w,h,d,...args){return this.shape(unitBall,c,x,y,z,w,h,d,...args)}
 tube(c,x,y,z,r,h,rx=0,ry=0,rz=0,m=solid,n=10,top=1){
  const k=n+'_'+top,g=tubeCache[k]??=new T.CylinderGeometry(top,1,1,n)
  return this.shape(g,c,x,y,z,r,h,r,rx,ry,rz,m)
 }
 beam(c,a,b,r,m=solid,n=6,top=1){
  let dir=b.clone().sub(a),pos=a.clone().lerp(b,.5)
  rot.setFromQuaternion(quat.setFromUnitVectors(vec(0,1,0),dir.clone().normalize()),'YXZ')
  return this.tube(c,pos.x,pos.y,pos.z,r,dir.length(),rot.x,rot.y,rot.z,m,n,top)
 }
 finish(shadow=true){
  for(let [m,a] of this.data){
   let g=new T.BufferGeometry()
   for(let [name,key,len] of [['position','p',3],['normal','n',3],['color','c',3],['uv','uv',2]])g.setAttribute(name,new T.Float32BufferAttribute(a[key],len))
   g.setIndex(a.i);g.computeBoundingSphere()
   mesh(this.parent,g,m,0,0,0,shadow&&m!==lit)
  }
  this.data.clear();return this.parent
 }
}
const softTex=canvasTex(128,128,c=>{
 let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffffff9a');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)
})
const shadowMat=new T.MeshBasicMaterial({color:0x120f22,map:softTex,transparent:true,opacity:.85,depthWrite:false})
const flat=new T.PlaneGeometry(1,1)
function contact(parent,w,d,y=.035){let s=mesh(parent,flat,shadowMat,0,y,0,false);s.rotation.x=-pi/2;s.scale.set(w,d,1);return s}
function glow(parent,c,x,y,z,w,h,opacity=.7){
 let s=new T.Sprite(new T.SpriteMaterial({map:softTex,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity}))
 s.scale.set(w,h,1);s.layers.enable(1);return add(parent,s,x,y,z)
}
const noiseCode=`
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return noise(p)*.5+noise(p*2.09)*.25+noise(p*4.15)*.14+noise(p*8.5)*.07+noise(p*17.)*.04;}`
function atmosphere(){
 const uniforms={night,storm,sun:{value:sunDir},t:{value:0}}
 const common=`uniform float night,storm;uniform vec3 sun;uniform float t;varying vec3 wp;`
 const vertexShader=common+`void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`
 // Both shaders use display-referred palette values.
 sky=mesh(scene,new T.SphereGeometry(1700,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms,vertexShader,
 fragmentShader:common+noiseCode+`
 void main(){
 vec3 d=normalize(wp-cameraPosition);
 float h=max(0.,d.y),a=max(dot(d,sun),0.),s=distance(d,sun);
 vec3 base=mix(vec3(.96,.66,.56),vec3(.21,.50,.64),smoothstep(.0,.48,h));
 base=mix(base,vec3(.035,.17,.32),smoothstep(.38,.98,h));
 base+=vec3(.16,.093,.01)*pow(a,5.)+vec3(.42,.17,.018)*pow(a,45.);
 vec2 p=d.xz/(h+.085)*vec2(1.4,3.)+t*.003;
 float cloud=smoothstep(.47,.76,fb(p+fb(p*1.9)))*smoothstep(.015,.18,h);
 vec3 cc=mix(vec3(1.,.61,.47),vec3(.33,.37,.53),smoothstep(.13,.6,h))+vec3(.25,.15,.02)*pow(a,12.);
 base=mix(base,cc,cloud*.86);
 base+=vec3(.8,.48,.15)*exp(-s*17.);
 base=mix(base,vec3(1.,1.,.86),1.-smoothstep(.038,.040,s));
 vec3 after=mix(vec3(.36,.19,.32),vec3(.025,.071,.18),smoothstep(0.,.50,h));
 float star=step(.9984,hash(floor(d.xz/(h+.5)*400.)))*smoothstep(.06,.36,h);
 after+=vec3(star)*.78*(1.-cloud);
 after=mix(after,vec3(.18,.21,.32),cloud*.85);
 after+=vec3(.39,.48,.65)*exp(-s*12.)+vec3(.83,.91,1.)*(1.-smoothstep(.021,.022,s));
 base=mix(base,after,night);
 base=mix(base,vec3(.055,.099,.16)+cloud*.081,storm*.87);
 gl_FragColor=vec4(base,1.);
 }`}),0,0,0,false)
 sky.renderOrder=-10
 sea=mesh(scene,new T.PlaneGeometry(3600,3600),new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:common+noiseCode+`
 void main(){
 vec3 d=normalize(wp-cameraPosition);
 float h=max(-d.y,0.);
 vec2 p=wp.xz*vec2(.55,1.9);
 float w=fb(p+vec2(.27*t,.6*t))+noise(p*2.-t*.6)*.13;
 float a=dot(normalize(d.xz),normalize(sun.xz));
 vec3 sea=mix(vec3(.055,.29,.36),vec3(.77,.60,.60),exp(-h*12.));
 sea+=vec3(.1,.16,.17)*(w-.5)*2.;
 float r=pow(max(0.,a),30.);
 sea+=vec3(.66,.29,.1)*r*(1.-h)*(.22+smoothstep(.51,.8,w));
 sea+=vec3(1.,.72,.42)*smoothstep(.66,.72,w)*pow(max(0.,a),140.)*(1.-h);
 sea=mix(sea,sea*vec3(.18,.26,.41)+vec3(.012,.01,.025),night);gl_FragColor=vec4(sea,1.);
 }`}),200,-1.4,300,false)
 sea.rotation.x=-pi/2;sea.layers.disable(1)
}
function resize(){
 if(!renderer)return
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(devicePixelRatio,1.35)*renderScale);renderer.setSize(innerWidth,innerHeight,false)
}
window.addEventListener('resize',resize)
function graphics(){
 renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance',alpha:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.fog=new T.FogExp2(0xefa888,.00236)
 scene.add(ambient=new T.HemisphereLight(0xc4dcff,0x958ca9,.865),sun,sun.target)
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-52,right:52,top:52,bottom:-52,near:1,far:270})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.026;sun.shadow.bias=-.00018
 atmosphere();initWeather();resize()
}
function drawScene(t){
 updateWeather(t);sky.position.copy(camera.position);sky.material.uniforms.t.value=t
 let x=Math.round(camera.position.x/2)*2,z=Math.round(camera.position.z/2)*2
 sun.target.position.set(x,0,z);sun.position.set(x-68,46,z-115)
 reflectRoad()
 renderer.render(scene,camera)
}

const mirrorCam=new T.PerspectiveCamera(),mirrored=new T.WebGLRenderTarget(512,288)
const reflectMatrix=new T.Matrix4(),refAmount={value:0}
function environment(){
 const env=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const probe=new T.CubeCamera(.1,1200,env)
 probe.position.set(-5,1.45,546)
 sky.position.copy(probe.position);sun.position.set(-72,50,425);sun.target.position.set(-5,0,546)
 probe.update(renderer,scene)
 paint.envMap=env.texture;paint.combine=T.MixOperation;paint.reflectivity=.23
 paint.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <envmap_fragment>',`
   specularStrength *= .48+1.95*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   #include <envmap_fragment>
  `)
 }
 paint.needsUpdate=true
 scene.traverse(o=>{if(o.material===asphalt||o.material===paving||o.material===grass||o.material===sand||o.material===foundation)o.layers.disable(1)})
 asphalt.onBeforeCompile=shader=>{
  shader.uniforms.mirror={value:mirrored.texture}
  shader.uniforms.night=night;shader.uniforms.storm=storm;shader.uniforms.mp={value:reflectMatrix}
  shader.uniforms.amount=refAmount
  shader.vertexShader='varying vec3 pointW;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npointW=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 pointW; uniform float night,storm; uniform sampler2D mirror; uniform mat4 mp; uniform float amount;\n'+noiseCode+'\n'+shader.fragmentShader.replace('#include <output_fragment>',`
   vec3 eye=normalize(cameraPosition-pointW);
   float f=pow(1.-abs(eye.y),3.);
   float mask=fb(pointW.xz*.49);
   float wet=mix(smoothstep(.46,.72,mask),.82,storm);
   float rough=hash(floor(pointW.xz*65.));
   outgoingLight*=.67+.52*mask;
   if(amount>.01){
    vec4 p=mp*vec4(pointW.x,0.,pointW.z,1.);
    vec2 uv=.5+.5*p.xy/p.w;
    uv.y+=(rough-.5)*(.018+.062*(1.-wet));
    uv.x+=.006*(mask-.5);
    vec3 tint=texture2D(mirror,uv).rgb;
    outgoingLight=mix(outgoingLight,tint,amount*(.024+.30*wet)*(.42+f));
   }
   float sparkle=pow(max(0.,dot(eye,normalize(vec3(.50,.17,1.)))),54.);
   outgoingLight+=vec3(.94,.43,.16)*sparkle*(.13+wet*.75)*(.5+.64*rough)*(1.-night*.98);
   #include <output_fragment>
  `)
 }
 asphalt.needsUpdate=true
}
function reflectRoad(){
 refAmount.value=options.quality===0?0:1-clamp((camera.position.y-6)/17,0,1)
 if(refAmount.value<.01)return
 mirrorCam.position.copy(camera.position);mirrorCam.position.y*=-1
 mirrorCam.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ')
 mirrorCam.layers.set(1);mirrorCam.aspect=camera.aspect;mirrorCam.fov=camera.fov
 mirrorCam.near=.07;mirrorCam.far=480;mirrorCam.updateProjectionMatrix();mirrorCam.updateMatrixWorld()
 reflectMatrix.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse)
 renderer.shadowMap.autoUpdate=false
 renderer.setRenderTarget(mirrored);renderer.render(scene,mirrorCam);renderer.setRenderTarget(null)
 renderer.shadowMap.autoUpdate=true
}

let weather=0,rain,headlamp,lastWeatherTime=0
function initWeather(){
 headlamp=new T.SpotLight(0xffebc4,0,43,.62,.71,1.2)
 scene.add(headlamp,headlamp.target)
 let drops=new Float32Array(1250*6)
 for(let j=0;j<drops.length;j+=6){
  let x=Math.random()*40-20,z=Math.random()*40-20,y=Math.random()*22
  drops.set([x,y,z,x+.045,y+.46,z+.019],j)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(drops,3))
 rain=new T.LineSegments(g,new T.LineBasicMaterial({color:0xb0d9ff,transparent:true,opacity:.35,depthWrite:false}));rain.frustumCulled=false
 scene.add(rain)
}
function updateWeather(t){
 let dt=clamp(t-lastWeatherTime,0,.1);lastWeatherTime=t
 night.value=ease(night.value,weather?1:0,dt*2.5);storm.value=ease(storm.value,weather===2?1:0,dt*2.5)
 let n=night.value,r=storm.value
 sun.color.copy(color(0xffc291)).lerp(color(0xb5caff),n)
 sun.intensity=1.83-1.36*n-.19*r
 ambient.intensity=.865-.46*n
 ambient.color.copy(color(0xc4dcff)).lerp(color(0x9eaef6),n)
 scene.fog.color.copy(color(0xefa888)).lerp(color(0x392c51),n).lerp(color(0x26334a),r)
 scene.fog.density=.00236+n*.0007+r*.0021
 paint.reflectivity=.23-.14*n
 headlamp.intensity=0
 if(ride&&!preview){
  let p=ride.p,dx=-sin(ride.yaw),dz=-cos(ride.yaw)
  headlamp.position.set(p.x+dx*2,p.y+1.25,p.z+dz*2)
  headlamp.target.position.set(p.x+dx*14,p.y-.6,p.z+dz*14)
  headlamp.intensity=n*6
 }
 for(let s of lightPool)if(s.visible){s.material.opacity=.435+n*.5;s.scale.set(2.35+n*2.8,1.25+n*2.8,1)}
 rain.visible=r>.05&&!preview
 if(rain.visible){
  rain.material.opacity=r*.27;rain.position.copy(camera.position);rain.position.y-=9
  let att=rain.geometry.attributes.position,a=att.array
  for(let j=1;j<a.length;j+=6){a[j]=(a[j]-dt*23+22)%22;a[j+3]=a[j]+.46}
  att.needsUpdate=true
 }
}
function changeWeather(){
 weather=(weather+1)%3
 toast(['Gün batımı','Gece • Mercan Körfezi','Gece yağmuru • Yol kaygan'][weather])
}
