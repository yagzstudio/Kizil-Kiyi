const assert=require('node:assert/strict')
module.exports=async(p,shot)=>{
 p.setDefaultTimeout(20000)
 const key=k=>p.keyboard.press(k),ev=expr=>p.evaluate(expr),wait=ms=>p.waitForTimeout(ms)
 await p.click('#start');await p.waitForFunction(()=>ready);await key('Enter')
 await key('m');await p.getByText('Doğu Limanı • Sprint',{exact:false}).first().click()
 await wait(350);await key('e');await wait(300)
 console.log(await ev('[mode,panel,station]'))
 await p.getByText('TURU BAŞLAT').first().click()
 await wait(350);await shot('countdown')
 console.log(await ev(`(()=>{
 let steps=0
 while(sprint.time<0&&steps++<250)simulate(1/60)
 keys.add('KeyW')
 for(let i=0;i<420;i++)simulate(1/60)
 keys.clear()
 return [sprint.index,ride.p,ride.speed,ride.hp]
 })()`))
 await shot('sprint')
 await ev(`ride.speed=0;for(let pt of circuit){ride.p.set(pt.x,0,pt.z);simulate(.016)}`)
 assert(await ev('!sprint&&progress.lap>0'))
 await p.reload();await p.waitForFunction(()=>progress.lap>0)
 console.log(await ev('progress'))
}
