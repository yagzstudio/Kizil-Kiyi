'use strict';
const sound={
 ctx:null,beat:0,clock:0,
 init(){
  if(this.ctx){this.ctx.resume();return}
  if(!window.AudioContext)return
  const a=this.ctx=new AudioContext(),bus=this.bus=a.createGain()
  bus.connect(a.destination);this.sync()
  this.noise=a.createBuffer(1,a.sampleRate,a.sampleRate)
  let d=this.noise.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  this.engine=a.createOscillator();this.engine.type='sawtooth'
  this.gain=a.createGain();this.gain.gain.value=0
  this.filter=a.createBiquadFilter();this.filter.frequency.value=300
  this.engine.connect(this.filter).connect(this.gain).connect(bus);this.engine.start()
  this.wind=a.createBufferSource();this.wind.buffer=this.noise;this.wind.loop=true
  this.windGain=a.createGain();this.windGain.gain.value=0
  const windFilter=a.createBiquadFilter();windFilter.frequency.value=1460
  this.wind.connect(windFilter).connect(this.windGain).connect(bus);this.wind.start()
  this.siren=a.createOscillator();this.siren.type='triangle';this.sirenGain=a.createGain();this.sirenGain.gain.value=0
  this.siren.connect(this.sirenGain).connect(bus);this.siren.start()
  this.clock=a.currentTime
 },
 sync(){if(this.bus)this.bus.gain.value=options.mute?0:options.volume},
 tone(freq,end,duration,volume,type='sine',delay=0,cut=4000){
  if(!this.ctx||options.mute)return
  const a=this.ctx,t=a.currentTime+delay,g=a.createGain(),f=a.createBiquadFilter()
  let o
  if(type==='noise'){o=a.createBufferSource();o.buffer=this.noise;o.loop=true}
  else{o=a.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)}
  f.frequency.value=cut;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008)
  g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(f).connect(g).connect(this.bus);o.start(t);o.stop(t+duration)
 },
 effect(id){
  const s=(...args)=>this.tone(...args)
  if(id==='click')s(650,320,.095,.13,'triangle')
  if(id==='enter'){s(143,53,.22,.33);s(250,90,.14,.22,'noise',0,900)}
  if(id==='shot'){s(178,36,.32,.48);s(1,1,.4,.47,'noise');s(90,34,.43,.19,'triangle',.045)}
  if(id==='flat'){s(1,1,.81,.29,'noise',0,2600);s(140,38,.14,.27)}
  if(id==='punch'){s(1,1,.19,.2,'noise',0,770);s(131,39,.17,.28)}
  if(id==='step')s(1,1,.11,.097,'noise',0,580)
  if(id==='crash'){s(97,28,.52,.36);s(1,1,.62,.4,'noise',0,1290)}
  if(id==='reload'){s(1,1,.13,.19,'noise');s(1,1,.095,.21,'noise',.34)}
  if(id==='win')[330,440,554,660].forEach((f,i)=>s(f,f,1.1,.15,'triangle',i*.115))
 },
 update(speed=0,plane=false,active=false){
  if(!this.ctx)return
  let t=this.ctx.currentTime
  let rpm=plane?56+speed*1.6:37+speed*.94+(speed%12)*4.2
  this.filter.frequency.setTargetAtTime(135+rpm*2,t,.08)
  this.engine.frequency.setTargetAtTime(rpm,t,.09)
  this.gain.gain.setTargetAtTime(active?.074+speed*.0013:.0001,t,.1)
  let air=mode==='play'?.005+storm.value*.083+speed*.00079:0
  this.windGain.gain.setTargetAtTime(air,t,.23)
  const nearest=police.reduce((a,c)=>min(a,dist(c.p,pos())),200)
  this.sirenGain.gain.setTargetAtTime(mode==='play'?clamp((96-nearest)/96,0,1)*.048:0,t,.14)
  this.siren.frequency.setTargetAtTime(810+260*sin(t*5),t,.08)
  if(!options.music||options.mute||document.hidden)return
  if(t>this.clock+.25)this.clock=t
  while(this.clock<t+.18){
   let n=this.beat++,k=n%16,bar=Math.floor(n/16)%4,d=Math.max(.001,this.clock-t)
   const root=[55,43.654,65.406,48.999][bar]
   const play=(f,f2,len,g,kind='sine',cut)=>this.tone(f,f2,len,g,kind,d,cut)
   if(k%4===0)play(122,31,.24,.18)
   if(k===4||k===12)play(1,1,.28,.052,'noise',2900)
   if(k%2)play(1,1,.068,.022,'noise',8500)
   if([0,2,3,6,8,10,13,15].includes(k))play(root,root,.3,.104,'triangle')
   let chord=[1,bar===0?1.189:1.26,1.498,2]
   if(k%8===0)for(let f of chord)play(root*4*f,root*4*f,2.7,.026,'sawtooth',650)
   if(k%2===0){let f=root*8*chord[[0,2,1,2,3,2,1,2][k/2]];play(f,f,.47,.041,'triangle');this.tone(f,f,.46,.016,'sine',d+.23)}
   this.clock+=60/102/4
  }
 }
}
