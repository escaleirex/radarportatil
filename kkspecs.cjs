// Fichas técnicas completas do KuantoKusta (lidas no browser Ardia, que passa a proteção do site).
// Só vai buscar produtos que ainda não estão em specs.json; corre a cada 30 min a partir do server.js.
const fs=require('fs'),{execFile}=require('child_process')
const ARDIA='/Users/escaleira/.local/bin/ardia',FILE='specs.json'
const specs=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE)):{}
const ardia=(file,timeout)=>new Promise((ok,fail)=>execFile(ARDIA,['browse','script','--close','--timeout',timeout,'--out',file+'.out','-f',file],{maxBuffer:5e7,timeout:400000},(e,so,se)=>{
 if(e)return fail(Error((se||so||e.message).slice(0,300)))
 try{ok(JSON.parse(fs.readFileSync(file+'.out','utf8')))}catch(x){fail(x)}}))
const script=items=>`const items=${JSON.stringify(items)};
return await withTab('https://www.kuantokusta.pt/',async p=>p.evaluate(async items=>{
 const bid=JSON.parse(document.getElementById('__NEXT_DATA__').textContent).buildId,out={};
 for(let i=0;i<items.length;i+=4){
  await Promise.all(items.slice(i,i+4).map(async([id,slug])=>{try{
   const j=await (await fetch('/_next/data/'+bid+'/p/'+id+'/'+slug+'.json?id='+id+'&slug='+slug)).json(),f=j.pageProps?.features,pr=j.pageProps?.basePage?.product
   if(f?.featuresGroup)out[id]={d:String(f.description||'').replace(/<[^>]+>/g,' ').replace(/&[a-z#0-9]+;/g,' ').replace(/\\s+/g,' ').trim().slice(0,1800),e:[].concat(pr?.ean||[]).map(String),g:f.featuresGroup.map(g=>[g.name,g.features.map(x=>[x.name,x.value])])}
  }catch(e){}}))
  await new Promise(r=>setTimeout(r,350))}
 return out},items))`
;(async()=>{
 const rows=JSON.parse(fs.readFileSync('offers.json')).rows.filter(x=>x.shop==='KuantoKusta')
 const todo=rows.map(x=>x.url.split('/').slice(4,6)).filter(([id])=>id&&(!specs[id]||specs[id].d===undefined))
 for(let i=0;i<todo.length&&i<900;i+=100){
  fs.writeFileSync('tmp/kkspec-run.js',script(todo.slice(i,i+100)))
  try{Object.assign(specs,await ardia('tmp/kkspec-run.js','4m'))}catch(e){console.log('Specs:',e.message);break}
  fs.writeFileSync(FILE+'.tmp',JSON.stringify(specs));fs.renameSync(FILE+'.tmp',FILE)
 }
 console.log('Specs',Object.keys(specs).length,'de',rows.length)
})().catch(e=>{console.log(e.message);process.exit(1)})
