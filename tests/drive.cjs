const assert=require('node:assert/strict')
module.exports=async(p,shot)=>{
 p.setDefaultTimeout(20000)
 await p.click('#start');await p.waitForFunction(()=>ready)
 await p.keyboard.press('Enter');await p.keyboard.press('f')
 const steer=points=>p.evaluate(points=>{
  const report=[]
  for(const [x,z,maxSpeed,near] of points){
   let t=0
   while(t++<900){
    const dx=x-ride.p.x,dz=z-ride.p.z,d=Math.hypot(dx,dz)
    keys.clear()
    if(d<near)break
    const a=angle(Math.atan2(-dx,-dz)-ride.yaw)-ride.steer*.16
    if(Math.abs(a)>.022)keys.add(a>0?'KeyA':'KeyD')
    const target=Math.min(maxSpeed,Math.sqrt(28*d))
    if(ride.speed<target)keys.add('KeyW')
    else if(ride.speed>target+1)keys.add('KeyS')
    simulate(1/60)
   }
   report.push([t,ride.p.x|0,ride.p.z|0,ride.speed|0,ride.hp|0])
   if(t>900)break
  }
  keys.clear()
  for(let j=0;j<75;j++){if(ride.speed>1)keys.add('KeyS');else keys.clear();simulate(1/60)}
  keys.clear()
  return [report,station,ride.p,stage]
 },points)
 console.log(await steer([[-5.8,464,19,3],[19,451,9,2]]))
 await shot('arrival')
 assert.equal(await p.evaluate('station'),'garage')
 await p.keyboard.press('e');await p.getByText('ARACI ÇIKAR').click()
 console.log(await steer([[3,451,10,4],[2,348,15,4],[20,335,9,2]]))
 await shot('arrival2')
 assert.equal(await p.evaluate('station'),'shop')
}
