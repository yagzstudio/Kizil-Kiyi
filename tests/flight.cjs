const assert=require('node:assert/strict')
module.exports=async(p,shot)=>{
 p.setDefaultTimeout(20000)
 const ev=expr=>p.evaluate(expr)
 await p.click('#start');await p.waitForFunction(()=>ready);await p.keyboard.press('Enter')
 console.log(await ev(`(()=>{
   const result=[]
   stage=4;recover('air');board(mainPlane)
   keys.add('KeyW')
   for(let i=0;i<60*60;i++){
    if(stage===5){
     if(ride.p.y<flight[checkpoint].y-5)keys.add('ArrowUp')
     else keys.delete('ArrowUp')
    }
    if(stage===6&&!ride.assist){keys.clear();assistLanding(ride)}
    simulate(1/60)
    if(i%180===0)result.push([i/60,stage,checkpoint,ride?.p.x|0,ride?.p.y|0,ride?.p.z|0,ride?.assist?.length])
    if(stage===7||!ride)break
   }
   return result
 })()`))
 await shot('landed')
 assert(await ev('stage===7'))
 console.log(await ev(`[ride.p,ride.speed,stage]`))
}
