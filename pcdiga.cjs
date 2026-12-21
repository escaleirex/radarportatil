// Recolha dos portáteis da PCDIGA a partir do sitemap público oficial e fichas JSON-LD.
// Ritmo suave (4 em paralelo, 350 ms entre lotes); pára imediatamente se encontrar 403/Cloudflare.
const fs=require('fs')
const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FILE='imports/pcdiga.com.json'

async function getText(u){
 const r=await fetch(u,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(15000)})
 return {status:r.status,text:await r.text()}
}

;(async()=>{
 const maps=[]
 const idx=await getText('https://www.pcdiga.com/sitemap/sitemap.xml')
 if(idx.status!==200)throw Error('PCDIGA sitemap index HTTP '+idx.status)
 for(const m of idx.text.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g))maps.push(m[1])
 const urls=[]
 for(const sm of maps){
  const r=await getText(sm)
  if(r.status!==200)continue
  for(const m of r.text.matchAll(/<loc>(https:\/\/www\.pcdiga\.com\/computadores-e-software\/computadores-laptop\/computadores-portateis\/[^<]+)<\/loc>/g)){
   if(!/mochila|mala|capa|bolsa|carregador|bateria|base-|suporte-|adaptador|cabo-|pelicula|ecra-|teclado-para/i.test(m[1]))urls.push(m[1])
  }
 }
 const unique=[...new Set(urls)]
 if(!unique.length)throw Error('PCDIGA: 0 URLs de portáteis no sitemap')

 const old=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,'utf8')):[],map=new Map(old.map(x=>[x.url,x]))
 let ok=0,blocked=0
 for(let i=0;i<unique.length;i+=4){
  if(blocked>=3){console.log('PCDIGA: proteção/403 detetada, recolha interrompida sem contornar.');break}
  await Promise.all(unique.slice(i,i+4).map(async url=>{
   try{
    const r=await getText(url)
    if(r.status===403||r.status===429||/just a moment|attention required/i.test(r.text.slice(0,1200))){blocked++;return}
    if(r.status!==200)return
    blocked=0
    let p=null
    for(const m of r.text.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)){
     try{const j=JSON.parse(m[1]);if(j['@type']==='Product'){p=j;break}}catch{}
    }
    if(!p)return
    const o=[p.offers].flat()[0]||{}
    const price=Number(o.price||0)
    if(!(price>=100))return
    const avail=String(o.availability||'')
    const stock=/\/InStock$/.test(avail)?'Em stock':/\/OutOfStock$|\/SoldOut$/.test(avail)?'Sem stock':'Por confirmar'
    const title=String(p.name||'').replace(/\s+/g,' ').trim()
    const desc=String(p.description||'').replace(/\s+/g,' ').trim().slice(0,600)
    const img=[p.image].flat().filter(Boolean)[0]||''
    const cond=/Refurbished/i.test(String(o.itemCondition||''))||/recondicionado|grade [ab]/i.test(title)?'Recondicionado':'Por confirmar'
    map.set(url,{
     shop:'PCDIGA',title,price,desc,url,img,photos:img?[img]:[],
     ean:String(p.gtin13||p.gtin||'').replace(/\D/g,'')||undefined,
     mpn:p.mpn||p.sku||undefined,
     stock,condition:cond,checked:Date.now(),
     evidence:'Ficha JSON-LD oficial da PCDIGA'
    })
    ok++
   }catch{}
  }))
  await new Promise(r=>setTimeout(r,350))
 }
 const list=[...map.values()].filter(x=>Date.now()-x.checked<86400000)
 if(ok<20&&old.length>0)throw Error('PCDIGA: poucos registos ('+ok+'/'+unique.length+'), mantém dados anteriores')
 fs.writeFileSync(FILE+'.tmp',JSON.stringify(list));fs.renameSync(FILE+'.tmp',FILE)
 console.log('PCDIGA',list.length,'portáteis ('+list.filter(x=>x.stock==='Em stock').length+' em stock, '+ok+' atualizados)')
})().catch(e=>{console.error('PCDIGA erro:',e.message);process.exit(1)})
