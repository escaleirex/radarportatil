// Loja Online MEO: portáteis em imports/meo.json; as restantes categorias em imports/cat/.
const fs=require('fs'),{load}=require('cheerio'),{classify,writeCats}=require('./categorias.cjs')
const FILE='imports/meo.json',UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const NOT_LAPTOP=/\b(capa|mala|bolsa|mochila|adaptador|carregador|monitor|impressora|suporte|kit|coluna|projetor|bateria|base |teclado|rato|mouse|tablet|ipad|desktop|all[- ]in[- ]one|mini pc|secret[aá]ria|cadeira|auscultadores|headset|disco externo)\b/i
const sleep=n=>new Promise(r=>setTimeout(r,n))

async function getText(u){
 const r=await fetch(u,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(16000)})
 if(r.status===403||r.status===429)return {_blocked:r.status,status:r.status,text:''}
 return {status:r.status,text:await r.text()}
}

function cleanTitle(t){
 return load(String(t||'')).text().replace(/\s*[–—|-]\s*PCs\s*[–—|-]\s*Loja Online\s*\|\s*MEO\s*$/i,'').replace(/\s*\|\s*MEO\s*$/i,'').replace(/\s+/g,' ').trim()
}

;(async()=>{
 fs.mkdirSync('imports',{recursive:true})
 const sm=await getText('https://loja.meo.pt/sitemap.xml')
 if(sm._blocked||sm.status!==200)throw Error('MEO sitemap HTTP '+sm.status)
 const urls=[...new Set([...sm.text.matchAll(/<loc>(https:\/\/loja\.meo\.pt\/comprar\/(?:pcs|telemoveis|tablets|smart-tv|monitores|auriculares|auriculares-bluetooth|headphones|headsets|colunas|soundbars|consolas-de-jogos|carregadores|powerbanks-e-baterias|cabos-usb|cabos-hdmi|cabos-de-rede|acessorios-pcs|grandes-eletrodomesticos|pequenos-eletrodomesticos)\/[^<]+)<\/loc>/gi)].map(m=>m[1]))].sort((a,b)=>b.includes('/pcs/')-a.includes('/pcs/'))
 const out=[],others=[]
 let blocked=0
 for(let i=0;i<urls.length;i+=3){
  if(blocked>=3){console.log('MEO: rate-limit detetado, a parar.');break}
  const batch=await Promise.all(urls.slice(i,i+3).map(async url=>{
   try{
    const r=await getText(url)
    if(r._blocked){blocked++;return null}
    if(r.status!==200)return null
    blocked=0
    const $=load(r.text)
    let p=null
    for(const el of $('script[type*="ld"]').get()){
     try{const j=JSON.parse($(el).text());if(j['@type']==='Product'){p=j;break}}catch{}
    }
    if(!p)return null
    const offers=[p.offers].flat().filter(Boolean)
    const o=offers.find(x=>+x.price>0)||offers[0]
    const price=Number(o?.price)||0
    const h1=$('h1').first().text().replace(/\s+/g,' ').trim()
    const title=cleanTitle(h1||p.name)
    const laptop=url.includes('/comprar/pcs/')&&price>=150&&!NOT_LAPTOP.test(title)
    let other=laptop?null:classify(title)
    if(other===undefined)other=classify(url.split('/')[4].replaceAll('-',' '))
    if(!title||!(price>0)||!laptop&&!other)return null
    const avail=String(o?.availability||'')
    const disabled=/OutOfStock|SoldOut|BackOrder/i.test(avail)
    const inStock=/InStock/i.test(avail)
    const limited=/LimitedAvailability/i.test(avail)
    const rawImg=[p.image].flat()[0]
    const img=rawImg?new URL(rawImg.url||rawImg,url).href:''
    const ean=String(o?.gtin13||p.gtin13||p.gtin||'').replace(/\D/g,'')||undefined
    const desc=load(String(p.description||'')).text().replace(/\s+/g,' ').trim().slice(0,400)
    const cond=/recondicionado|semi.?novo|usado/i.test(title+' '+desc)?'Recondicionado':'Por confirmar'
    return {
     ...other,
     shop:'MEO Loja Online',
     title,
     price,
     desc,
     url,
     img,
     photos:img?[img]:[],
     ean,
     stock:disabled?'Sem stock':limited?'Stock limitado':inStock?'Em stock':'Por confirmar',
     condition:cond,
     checked:Date.now(),
     evidence:'Ficha de produto e disponibilidade publicada pela Loja Online MEO'
    }
   }catch{return null}
  }))
  for(const x of batch)if(x)(x.cat?others:out).push(x)
  await sleep(450)
 }
 if(out.length>=5){
  fs.writeFileSync(FILE+'.tmp',JSON.stringify(out))
  fs.renameSync(FILE+'.tmp',FILE)
 }
 if(others.length>=20)console.log('MEO, outras categorias:',writeCats('meo',others))
 console.log('MEO Loja Online:',out.length,'em stock:',out.filter(x=>x.stock==='Em stock').length)
})().catch(e=>{console.error('meo.cjs:',e.message);process.exit(1)})
