const assert=require('node:assert/strict')
module.exports=async(p,shot)=>{
 p.setDefaultTimeout(20000)
 await p.click('#start');await p.waitForFunction(()=>ready);await p.keyboard.press('Enter')
 await p.keyboard.press('f')
 for(let name of ['night','rain','sunset']){
  await p.keyboard.press('n');await p.evaluate('for(let i=0;i<32;i++){simulate(.09);updateWeather(time)}')
  await p.waitForTimeout(350);await shot(name)
 }
 await p.evaluate('ride.p.set(0,0,305);ride.yaw=-Math.PI/2;yaw=ride.yaw;stage=3;checkpoint=1')
 await p.waitForTimeout(450);await shot('center')
 await p.keyboard.press('p');await p.waitForTimeout(250)
 await p.getByText('Ayarlar',{exact:true}).last().click()
 await p.selectOption('#quality',{index:0})
 await p.keyboard.press('Escape');await p.keyboard.press('p')
 await p.waitForTimeout(500);console.log(await p.evaluate('[mode,renderer.shadowMap.enabled,renderScale]'))
 assert(await p.evaluate("mode==='play'&&renderScale===.7"))
}
