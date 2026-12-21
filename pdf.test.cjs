const fs=require('fs'),{JSDOM}=require('jsdom'),assert=require('node:assert')
let w=new JSDOM(fs.readFileSync('index.stage','utf8').replace('<script src="/icons.js"></script>',()=>'<script>'+fs.readFileSync('icons.js','utf8')+'</script>'),{runScripts:'dangerously',beforeParse(w){w.fetch=()=>fetch('http://127.0.0.1:4187/api');w.IntersectionObserver=class{constructor(f){w.loadmore=f}observe(){}};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false}}}).window
setTimeout(async()=>{
 try{
 let input=w.list.querySelectorAll('input')
 for(let el of [...input].slice(0,9))el.click()
 assert.equal(w.eval('picked.size'),9)
 const {comparison}=await import('./export.mjs')
 let pdf=comparison(w.matrix.querySelector('table'),w.eval('[...picked].map(u=>rows.find(x=>x.url===u))'))
 assert(pdf.getNumberOfPages()>=1);assert.equal(pdf.internal.pageSize.width>800,true)
 fs.writeFileSync('tmp/compare.pdf',Buffer.from(pdf.output('arraybuffer')))
 console.log(pdf.getNumberOfPages())
 }finally{w.close()}
},3500)
