// Recolha de ofertas de portáteis via agregador aberto Forretas.com (/informatica-e-gaming/portateis).
// Cobre FNAC, Worten, Rádio Popular, PC Componentes, Auchan, El Corte Inglés, Globaldata, Hipermercado, Digibest, MHR, PCBOX, Euronics, MediaMarkt, Amazon...
// Respeita robots.txt (apenas páginas públicas /informatica-e-gaming/portateis e /p/<id>/<slug>) e marca stock como "Por confirmar".
const fs=require('fs'),{load}=require('cheerio')
const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FILE='imports/forretas.com.json'

const SHOP_MAP={
 'fnac':'Fnac Portugal',
 'fnac portugal':'Fnac Portugal',
 'worten':'Worten',
 'pc componentes':'Pc Componentes',
 'pccomponentes':'Pc Componentes',
 'rádio popular':'Rádio Popular',
 'radio popular':'Rádio Popular',
 'global data':'Globaldata',
 'globaldata':'Globaldata',
 'hipermercado.pt':'Hipermercado',
 'hipermercado':'Hipermercado',
 'digi best':'Digibest',
 'digibest':'Digibest',
 'el corte inglés':'El Corte Inglés',
 'el corte ingles':'El Corte Inglés',
 'auchan':'Auchan',
 'pcbox':'PCBOX',
 'mhr':'MHR',
 'euronics':'Euronics',
 'mediamarkt':'MediaMarkt',
 'media markt':'MediaMarkt',
 'amazon':'Amazon Spain',
 'amazon.es':'Amazon Spain',
 'pcdiga':'PCDIGA',
 'pc diga':'PCDIGA',
 'chip7':'CHIP7',
 'novo atalho':'NovoAtalho',
 'novoatalho':'NovoAtalho',
 'castro electrónica':'Castro Electrónica',
 'castro electronica':'Castro Electrónica',
 'switch technology':'Switch Technology',
 'techinn':'TechInn',
 'aquario':'Aquário',
 'tek4life':'Tek4life'
}
const SKIP_SHOPS=new Set(['darty'])
const NOT_LAPTOP_ITEM=/\b(mochila|mala |mala$|bolsa|capa |funda|sleeve|carregador|bateria|adaptador|cabo |rato |mouse|teclado para|base |suporte|cooler|hub usb|docking|dock |película|protetor|ecrã lcd|ecra lcd|display lcd|monitor |impressora|tinteiro|toner|cadeira|secretária|webcam|auscultadores|headset|colunas|microfone|disco externo|ssd interno|memória ram|router|pendrive|tablet |ipad|galaxy tab|redmi pad|xiaomi pad|lenovo tab|caneta|stylus|para portátil|para macbook|para laptop|desktop|mini pc|mac mini|mac studio|imac|all[- ]in[- ]one|workstation|tower|thinkstation|thinkcentre|optiplex|prodesk|elitedesk|ideacentre|garantia|seguro|apple\s*care|protection plan|care\s*pack|contrato (?:estendido|extendido)|extended (?:service|warranty)|extens[ãa]o de garantia|danos acidentais|office 365|microsoft 365|antivírus)\b/i
const SLUG_BAD=/mochila|mala-|bolsa-|capa-|funda-|sleeve|carregador|bateria-|adaptador|cabo-|rato-|teclado-para|base-|suporte-|cooler-|hub-|dock|pelicula|protetor|ecra-lcd|monitor-|impressora|tinteiro|toner|cadeira|webcam|auscultadores|colunas|microfone|disco-externo|router|tablet|ipad|mac-mini|mac-studio|imac|all-in-one|desktop|mini-pc|tower|workstation/i

async function getText(u){
 try{
  const r=await fetch(u,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(12000)})
  if(r.status===403||r.status===429)return {_blocked:r.status,status:r.status,text:''}
  return {status:r.status,text:await r.text()}
 }catch{return {status:0,text:''}}
}

function normShop(raw){
 const s=String(raw||'').replace(/\s+/g,' ').trim()
 return SHOP_MAP[s.toLowerCase()]||s
}

;(async()=>{
 const p1=await getText('https://www.forretas.com/informatica-e-gaming/portateis?pagina=1')
 if(p1._blocked||p1.status!==200)throw Error('Forretas p1 HTTP '+p1.status)
 const maxPage=Math.min(35,Math.max(1,...[...p1.text.matchAll(/paginate_onClick\((\d+)\)/g)].map(m=>+m[1])))
 const links=new Set()
 const collectLinks=txt=>{
  for(const m of txt.matchAll(/href="(\/p\/\d+\/[^"]+)"/g)){
   if(!SLUG_BAD.test(m[1]))links.add(m[1])
  }
 }
 collectLinks(p1.text)
 let blocked=0
 for(let pg=2;pg<=maxPage;pg+=4){
  if(blocked>=3)break
  const batch=[]
  for(let k=pg;k<pg+4&&k<=maxPage;k++)batch.push(getText(`https://www.forretas.com/informatica-e-gaming/portateis?pagina=${k}`))
  const res=await Promise.all(batch)
  for(const r of res){
   if(r._blocked){blocked++;continue}
   if(r.status===200){blocked=0;collectLinks(r.text)}
  }
  await new Promise(r=>setTimeout(r,250))
 }

 const todo=[...links].slice(0,500)
 const out=[],seen=new Set(),today=new Date().toISOString().slice(0,10)
 const save=()=>{if(out.length>=30){fs.writeFileSync(FILE+'.tmp',JSON.stringify(out));fs.renameSync(FILE+'.tmp',FILE)}}
 blocked=0
 for(let i=0;i<todo.length;i+=8){
  if(blocked>=3){console.log('Forretas: rate-limit detetado, a parar.');break}
  const res=await Promise.all(todo.slice(i,i+8).map(async path=>{
   try{
    const r=await getText('https://www.forretas.com'+path)
    if(r._blocked){blocked++;return null}
    if(r.status!==200)return null
    blocked=0
    return {path,text:r.text}
   }catch{return null}
  }))
  for(const item of res){
   if(!item)continue
   const $=load(item.text)
   let ld={}
   try{ld=JSON.parse($('script[type="application/ld+json"]').first().text()||'{}')}catch{}
   const prodTitle=String(ld.name||$('h1').first().text()||'').replace(/\s+/g,' ').trim()
   if(!prodTitle||NOT_LAPTOP_ITEM.test(prodTitle))continue
   const ean=String(ld.gtin13||ld.gtin||'').replace(/\D/g,'')||undefined
   const rawImg=Array.isArray(ld.image)?ld.image[0]:(ld.image||'')
   const img=/forretas-brevemente|brevemente-disponivel|imagem[-_ ]?indispon|no[-_ ]?image/i.test(rawImg)?'':rawImg
   const perPageSeen=new Set()
   $('a[onclick*="stampGoogleTags"]').each((idx,el)=>{
    const rawShop=($(el).attr('onclick')||'').match(/stampGoogleTags\('([^']+)'/)?.[1]
    const rawHref=($(el).attr('href')||'').trim()
    if(!rawShop||!/^https?:\/\//.test(rawHref))return
    const shop=normShop(rawShop)
    if(!shop||SKIP_SHOPS.has(shop.toLowerCase()))return
    const url=rawHref.split('?source=forretas')[0].split('&source=forretas')[0]
    if(perPageSeen.has(shop+'|'+url)||seen.has(shop+'|'+url))return
    const row=$(el).closest('.grid-x, .row')
    const rowTxt=row.text().replace(/\s+/g,' ').trim()
    const prices=[...rowTxt.matchAll(/(\d[\d .]*[.,]\d{2})\s*€/g)].map(m=>parseFloat(m[1].replace(/\s/g,'').replace(/\.(?=\d{3})/g,'').replace(',','.')))
    const price=prices.find(v=>v>=150&&v<25000)
    if(!price)return
    perPageSeen.add(shop+'|'+url)
    seen.add(shop+'|'+url)
    const cond=/recondicionado|refurbished|outlet|caixa aberta|grade [ab]|usado/i.test(prodTitle+' '+rowTxt)?'Recondicionado':'Por confirmar'
    out.push({
     shop,
     title:prodTitle,
     price,
     desc:'Preço listado via Forretas.com. Confirma disponibilidade e variante na loja.',
     url,
     img:img||'',
     photos:img?[img]:[],
     ean,
     stock:'Por confirmar',
     condition:cond,
     source:'Forretas',
     observed:today,
     checked:Date.now(),
     evidence:'Preço listado via Forretas.com · confirmar stock na loja'
    })
   })
  }
  if((i/8)%10===9)save()
  await new Promise(r=>setTimeout(r,200))
 }

 if(out.length<50)throw Error('Forretas: recolha curta ('+out.length+'), mantém dados anteriores')
 fs.writeFileSync(FILE+'.tmp',JSON.stringify(out));fs.renameSync(FILE+'.tmp',FILE)
 const byShop={}
 for(const x of out)byShop[x.shop]=(byShop[x.shop]||0)+1
 console.log('Forretas',out.length,'ofertas de',todo.length,'fichas:',JSON.stringify(byShop))
})().catch(e=>{console.error('Forretas erro:',e.message);process.exit(1)})
