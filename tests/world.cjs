module.exports=async(p,shot)=>{
 await p.evaluate(()=>{
  window.time=1
  graphics();makeCity()
  let hero=person(-8,555,true);hero.down=0;pose(hero,.02,0)
  let car=vehicle(-5.9,552,.08)
  camera.position.set(-8,2.42,559)
  camera.lookAt(-7,1.48,551);drawScene(0)
  $('home').hidden=true
  console.log(JSON.stringify(renderer.info.render))
 })
 await shot('scene')
 await p.evaluate(()=>{camera.position.set(-3.5,1.16,556);camera.lookAt(-6.5,1.1,552);drawScene(1)})
 await shot('car')
}
