const fs=require('fs'),{JSDOM}=require('jsdom'),assert=require('node:assert')
let w=new JSDOM(fs.readFileSync('index.html','utf8').replace('<script src="/icons.js"></script>',()=>'<script>'+fs.readFileSync('icons.js','utf8')+'</script>'),{runScripts:'dangerously',url:'http://localhost/',beforeParse(w){w.ResizeObserver=class{observe(){}};w.matchMedia=()=>({matches:true});w.HTMLElement.prototype.scrollTo=()=>{};w.fetch=u=>fetch(new URL(u,process.env.RADAR||'http://127.0.0.1:4187'));w.IntersectionObserver=class{constructor(f){w.loadmore=f}observe(){}};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false}}}).window
const end=Date.now()+40000,go=async()=>{if(!w.list.children.length&&Date.now()<end)return void setTimeout(go,300);
 try{
 let input=w.list.querySelectorAll('input')
 for(let el of [...input].slice(0,9))el.click()
 assert.equal(w.eval('picked.size'),9)
 const {comparison}=await import('./export.mjs')
 let pdf=comparison(w.matrix.querySelector('table'),w.eval('[...picked].map(u=>rows.find(x=>x.url===u))'))
 assert(pdf.getNumberOfPages()>=1);assert.equal(pdf.internal.pageSize.width>800,true)
 fs.mkdirSync('tmp',{recursive:true});fs.writeFileSync('tmp/compare.pdf',Buffer.from(pdf.output('arraybuffer')))
 console.log(pdf.getNumberOfPages())
 }finally{w.close()}
}
go()
