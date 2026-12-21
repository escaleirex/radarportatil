// Recolha oficial dos portáteis da Darty via API JSON pública do Shopify (/collections/portateis/products.json).
// Rápido (~9 pedidos JSON, ~2s), sem scraping HTML nem bloqueios. Atualiza imports/darty.pt.json a cada 30 min.
const fs=require('fs'),{load}=require('cheerio')
const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FILE='imports/darty.pt.json'
const NOT_ACC=/^(capa|mala|bolsa|mochila|adaptador|carregador|monitor|impressora|suporte|kit|coluna|projetor|bateria|base |teclado|rato|hub|dock|cabo|película|protetor)\b/i

;(async()=>{
 const out=[],seen=new Set()
 for(let page=1;page<=25;page++){
  const r=await fetch(`https://darty.pt/collections/portateis/products.json?limit=250&page=${page}`,{headers:{'User-Agent':UA},signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw Error('Darty HTTP '+r.status+' na página '+page)
  const {products}=await r.json()
  if(!Array.isArray(products)||!products.length)break
  for(const p of products){
   const url='https://darty.pt/products/'+p.handle
   if(seen.has(url)||!p.title||NOT_ACC.test(p.title.trim()))continue
   seen.add(url)
   const v=(p.variants||[]).find(x=>x.available&&+x.price>0)||(p.variants||[])[0]
   const price=Number(v?.price||0)
   if(!(price>=100))continue
   const ean=String(v?.barcode||p.handle.match(/(\d{13})$/)?.[1]||'')
   const desc=p.body_html?load(p.body_html).text().replace(/\s+/g,' ').trim().slice(0,500):''
   const photos=(p.images||[]).map(i=>i.src).filter(Boolean).slice(0,12)
   const cond=/recondicionado|refurbished|semi.?novo|grade [ab]/i.test(p.title+' '+(p.tags||''))?'Recondicionado':'Por confirmar'
   out.push({
    shop:'DARTY',
    title:p.title.replace(/\s+/g,' ').trim(),
    price,
    desc,
    url,
    img:photos[0]||'',
    photos,
    ean:ean||undefined,
    mpn:v?.sku||undefined,
    stock:v?.available?'Em stock':'Sem stock',
    condition:cond,
    checked:Date.now(),
    evidence:v?.available?'API pública da loja (Shopify) · disponível para compra':'API pública da loja (Shopify) · sem stock'
   })
  }
  if(products.length<250)break
  await new Promise(r=>setTimeout(r,200))
 }
 if(out.length<50)throw Error('Darty: recolha demasiado curta ('+out.length+'), mantém dados anteriores')
 fs.writeFileSync(FILE+'.tmp',JSON.stringify(out));fs.renameSync(FILE+'.tmp',FILE)
 const inStock=out.filter(x=>x.stock==='Em stock').length
 console.log('DARTY',out.length,'portáteis ('+inStock+' em stock)')
})().catch(e=>{console.error('DARTY erro:',e.message);process.exit(1)})
