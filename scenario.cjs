const fs=require('fs'),{JSDOM}=require('jsdom'),assert=require('node:assert')
let w=new JSDOM(fs.readFileSync('index.html','utf8').replace('<script src="/icons.js"></script>',()=>'<script>'+fs.readFileSync('icons.js','utf8')+'</script>'),{runScripts:'dangerously',beforeParse(w){w.fetch=()=>fetch('http://127.0.0.1:4187/api');w.IntersectionObserver=class{constructor(f){w.loadmore=f}observe(){}};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false}}}).window
setTimeout(()=>{
let run=s=>w.eval(s)
run(`preferTouch.checked=preferMetal.checked=preferLight.checked=true;baseline.value='Apple M5 10-Core'`)
for(let step of ['','hi.value=1700','minRam.value=32','minDisk.value=1000','minSize.value=14;maxSize.value=15.3','minPx.value=2000;maxPx.value=3072','active.panel=new Set(["OLED"])','minHz.value=121','maxKg.value=1.6','active.dedicated=new Set(["Não"])','active.os=new Set(["Windows","Linux","Sem SO"])','minHours.value=10','beat.selectedIndex=1','unknown.checked=true']){
run(step+';filter()');console.log(step,run('found.length'),w.coverage.textContent.slice(0,230))}
run('resetAll();hi.value=1700;minRam.value=32;minDisk.value=1000;minSize.value=14;maxSize.value=15.3;filter()')
console.log(run('found.map(x=>[shortName(x),x.shop,x.price,x.size,x.ram,x.disk,x.px,x.panel,x.hz,x.kg,x.hours,x.dedicated,x.multi])'))
w.close()},3500)
