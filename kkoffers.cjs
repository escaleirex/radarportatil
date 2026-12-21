// Preços por vendedor e fichas técnicas em falta do KuantoKusta (lidos numa única passagem pelo browser Ardia).
// Atualiza sellers.json e specs.json de forma atómica; corre a cada 30 min a partir do server.js.
// Suporta --only-missing para atualizar apenas produtos ainda sem ofertas ou sem ficha técnica.
const fs=require('fs'),{execFile}=require('child_process')
const ARDIA=process.env.ARDIA_BIN||'/Users/escaleira/.local/bin/ardia',FILE='sellers.json',SPECS_FILE='specs.json',LOCK='tmp/kkoffers.lock'
const onlyMissing=process.argv.includes('--only-missing')
if(!fs.existsSync(ARDIA)){console.log('Ofertas: Ardia CLI não disponível neste servidor, mantém sellers.json existente.');process.exit(0)}

function acquireLock(){
 try{
  if(fs.existsSync(LOCK)){
   const pid=Number(fs.readFileSync(LOCK,'utf8').trim())
   if(pid&&pid!==process.pid){try{process.kill(pid,0);return false}catch{}}
  }
  fs.writeFileSync(LOCK,String(process.pid))
  return true
 }catch{return true}
}
function releaseLock(){try{if(fs.existsSync(LOCK)&&Number(fs.readFileSync(LOCK,'utf8').trim())===process.pid)fs.unlinkSync(LOCK)}catch{}}

const ardia=(file,timeout)=>new Promise((ok,fail)=>execFile(ARDIA,['browse','script','--close','--timeout',timeout,'--out',file+'.out','-f',file],{maxBuffer:5e7,timeout:400000},(e,so,se)=>{
 if(e)return fail(Error((se||so||e.message).slice(0,300)))
 try{ok(JSON.parse(fs.readFileSync(file+'.out','utf8')))}catch(x){fail(x)}}))

async function ardiaRetry(file,timeout){
 for(let attempt=0;attempt<3;attempt++){
  try{return await ardia(file,timeout)}catch(e){
   const transient=/Target\.attachToTarget|tab closed|Too many programs/i.test(e.message)
   if(!transient||attempt===2)throw e
   await new Promise(r=>setTimeout(r,2500*(attempt+1)))
  }
 }
}

const script=items=>`const items=${JSON.stringify(items)};
return await withTab('https://www.kuantokusta.pt/',async p=>p.evaluate(async items=>{
 const ndEl=document.getElementById('__NEXT_DATA__');
 if(!ndEl)return {_blocked:'Sem __NEXT_DATA__ ('+(document.title||location.href)+')'};
 const bid=JSON.parse(ndEl.textContent).buildId,offers={},specs={};
 let blocked=0;
 for(let i=0;i<items.length;i+=4){
  if(blocked>=3)return {_blocked:'HTTP 403/429 consecutivo',offers,specs};
  await Promise.all(items.slice(i,i+4).map(async([id,slug,wantSpec])=>{try{
   const r=await fetch('/_next/data/'+bid+'/p/'+id+'/'+slug+'.json?id='+id+'&slug='+slug);
   if(r.status===403||r.status===429){blocked++;return}
   if(!r.ok)return;
   blocked=0;
   const j=await r.json(),pr=j.pageProps?.basePage?.product,o=pr?.offers;
   if(o)offers[id]=o.map(q=>[q.storeName,q.price,(q.lastCheckedAt||'').slice(0,10),q.sellerId]);
   if(wantSpec){
    const f=j.pageProps?.features;
    if(f?.featuresGroup)specs[id]={d:String(f.description||'').replace(/<[^>]+>/g,' ').replace(/&[a-z#0-9]+;/g,' ').replace(/\\s+/g,' ').trim().slice(0,1800),e:[].concat(pr?.ean||[]).map(String),g:f.featuresGroup.map(g=>[g.name,g.features.map(x=>[x.name,x.value])])};
   }
  }catch(e){}}));
  await new Promise(r=>setTimeout(r,300));
 }
 return {offers,specs};
},items))`

;(async()=>{
 if(!acquireLock()){console.log('Ofertas: já existe uma recolha em curso, a ignorar.');return}
 process.on('exit',releaseLock)
 const old=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE)):{}
 const specs=fs.existsSync(SPECS_FILE)?JSON.parse(fs.readFileSync(SPECS_FILE)):{}
 const rows=JSON.parse(fs.readFileSync('offers.json')).rows.filter(x=>x.shop==='KuantoKusta')
 let todo=rows.map(x=>{
  const [id,slug]=x.url.split('/').slice(4,6)
  return [id,slug,(!specs[id]||specs[id].d===undefined)?1:0]
 }).filter(([id,slug])=>id&&slug)
 if(onlyMissing)todo=todo.filter(([id,,wantSpec])=>!old[id]||wantSpec)
 if(!todo.length){console.log('Ofertas: nada em falta.');return}

 const fresh={}
 let specsAdded=0
 for(let i=0;i<todo.length;i+=150){
  fs.writeFileSync('tmp/kkoffers-run.js',script(todo.slice(i,i+150)))
  let res
  try{res=await ardiaRetry('tmp/kkoffers-run.js','4m')}catch(e){console.log('Ofertas:',e.message);break}
  if(res?._blocked){
   console.log('KuantoKusta bloqueado/CAPTCHA:',res._blocked,'— recolha interrompida sem contornar proteção.')
   if(res.offers)Object.assign(fresh,res.offers)
   if(res.specs&&Object.keys(res.specs).length){Object.assign(specs,res.specs);specsAdded+=Object.keys(res.specs).length}
   break
  }
  if(res?.offers)Object.assign(fresh,res.offers)
  if(res?.specs&&Object.keys(res.specs).length){
   Object.assign(specs,res.specs)
   specsAdded+=Object.keys(res.specs).length
   fs.writeFileSync(SPECS_FILE+'.tmp',JSON.stringify(specs));fs.renameSync(SPECS_FILE+'.tmp',SPECS_FILE)
  }
 }

 const freshCount=Object.keys(fresh).length
 if(!onlyMissing&&freshCount<todo.length*0.5){
  throw Error('KuantoKusta: recolha incompleta ('+freshCount+'/'+todo.length+'), mantém os dados anteriores')
 }
 const next=onlyMissing?{...old}:{},today=new Date().toISOString().slice(0,10)
 for(let [id,offers] of Object.entries(fresh)){
  const best={}
  for(const [shop,price,date,sid] of offers)if(price>0&&(!best[shop]||price<best[shop].price))best[shop]={shop,price,date:date||today,sid}
  next[id]=Object.values(best).map(q=>{const d=(old[id]||[]).find(o=>o.shop===q.shop&&o.direct);return d?{...q,direct:d.direct}:q})
 }
 if(!onlyMissing)for(const [id,l] of Object.entries(old))if(!next[id]&&l.some(q=>q.direct))next[id]=l
 if(freshCount>0){
  fs.writeFileSync(FILE+'.tmp',JSON.stringify(next));fs.renameSync(FILE+'.tmp',FILE)
 }
 console.log('Ofertas',Object.keys(next).length,'produtos ('+freshCount+' atualizados, +'+specsAdded+' fichas)')
})().catch(e=>{releaseLock();console.log(e.message);process.exit(1)})
