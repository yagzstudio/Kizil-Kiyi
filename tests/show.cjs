const {chromium}=require("playwright")
const {pathToFileURL}=require("url")
const {resolve}=require("path")
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log(e.stack))
 p.on('console',m=>{if(m.type()!=='warning'||!m.text().includes('deprecated'))console.log(m.text().slice(0,1200))})
 await p.goto(pathToFileURL(resolve(process.env.ENTRY||'Kızıl Kıyı.html')).href)
 const shot=async name=>{await p.screenshot({path:'tests/'+name+'.jpg',quality:90})}
 await p.waitForTimeout(1250)
 await shot('home')
 for(const name of process.argv.slice(2)){
  if(name!==process.argv[2]){
   await p.evaluate(()=>localStorage.clear())
   await p.reload()
  }
  console.log('Test',name)
  await require('./'+name+'.cjs')(p,shot)
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
