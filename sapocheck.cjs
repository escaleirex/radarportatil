// Recolha de ofertas de portáteis via agregador aberto SAPO Check (check.sapo.pt).
// Respeita robots.txt (usa apenas /categoria/portateis, /pesquisa e /produto/...; nunca /api/ nem /ir/).
// Cobre Worten, Fnac, PCDiga, Rádio Popular, NovoAtalho, MHR, Castro Electrónica, CHIP7, Globaldata, Auchan, El Corte Inglés, PcComponentes...
// Marca sempre o stock como "Por confirmar" (nunca inventa "Em stock").
const fs=require('fs'),{load}=require('cheerio')
const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FILE='imports/sapocheck.pt.json'

const DOMAIN_TO_SHOP=[
 ['worten.pt','Worten'],
 ['fnac.pt','Fnac Portugal'],
 ['pcdiga.com','PCDIGA'],
 ['radiopopular.pt','Rádio Popular'],
 ['novoatalho.pt','NovoAtalho'],
 ['mhr.pt','MHR'],
 ['castroelectronica.pt','Castro Electrónica'],
 ['chip7.pt','CHIP7'],
 ['globaldata.pt','Globaldata'],
 ['auchan.pt','Auchan'],
 ['pccomponentes.pt','Pc Componentes'],
 ['elcorteingles.pt','El Corte Inglés'],
 ['euronics.pt','Euronics'],
 ['chipman.pt','Chipman'],
 ['switchtechnology.pt','Switch Technology'],
 ['pcbox.pt','PCBOX'],
 ['clickfiel.pt','Clickfiel'],
 ['mediamarkt.pt','MediaMarkt'],
 ['tek4life.pt','Tek4life'],
 ['imperiomultimedia.pt','Império Multimédia']
]
const NOT_LAPTOP_ITEM=/\b(mochila|mala |mala$|bolsa|capa |funda|sleeve|carregador|bateria|adaptador|cabo |rato |mouse|teclado para|base |suporte|cooler|hub usb|docking|dock |película|protetor|ecrã lcd|ecra lcd|display lcd|monitor |impressora|tinteiro|toner|cadeira|secretária|webcam|auscultadores|headset|colunas|microfone|disco externo|ssd interno|memória ram|router|pendrive|tablet |ipad|galaxy tab|redmi pad|xiaomi pad|lenovo tab|caneta|stylus|para portátil|para macbook|para laptop|desktop|mini pc|mac mini|mac studio|imac|all[- ]in[- ]one|workstation|tower|thinkstation|thinkcentre|optiplex|prodesk|elitedesk|ideacentre|garantia|seguro|apple\s*care|protection plan|care\s*pack|contrato (?:estendido|extendido)|extended (?:service|warranty)|extens[ãa]o de garantia|danos acidentais|office 365|microsoft 365|antivírus|zenscreen|monitor portátil)\b/i
const SLUG_BAD=/mochila|mala-|bolsa-|capa-|funda-|sleeve|carregador|bateria-|adaptador|cabo-|rato-|teclado-para|base-|suporte-|cooler-|hub-|dock|pelicula|protetor|ecra-|monitor-|impressora|tinteiro|toner|cadeira|webcam|auscultadores|colunas|microfone|disco-externo|router|tablet|ipad|mac-mini|mac-studio|imac|all-in-one|desktop|mini-pc|tower|workstation|zenscreen/i

const QUERIES=[
 'macbook air','macbook pro','lenovo thinkpad','lenovo ideapad','lenovo legion','lenovo yoga','lenovo loq',
 'asus vivobook','asus zenbook','asus rog','asus tuf','asus expertbook',
 'hp omnibook','hp victus','hp pavilion','hp probook','hp elitebook','hp omen','portatil hp',
 'acer aspire','acer swift','acer nitro','acer predator',
 'msi katana','msi cyborg','msi modern','msi prestige','msi stealth',
 'dell inspiron','dell latitude','dell xps','surface laptop','chromebook','gigabyte gaming','lg gram','galaxy book',
 'portatil oled','portatil rtx','portatil 32gb','portatil 16gb','portatil gaming'
]

async function getText(u){
 try{
  const r=await fetch(u,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(20000)})
  if(r.status===403||r.status===429)return {_blocked:r.status,status:r.status,text:''}
  return {status:r.status,text:await r.text()}
 }catch{return {status:0,text:''}}
}

function shopFromUrl(u){
 try{
  const h=new URL(u).hostname.toLowerCase()
  for(const [dom,name] of DOMAIN_TO_SHOP)if(h===dom||h.endsWith('.'+dom))return name
 }catch{}
 return null
}

;(async()=>{
 const links=new Set()
 const collect=txt=>{
  for(const m of txt.matchAll(/href="(\/produto\/\d+\/[^"]+)"/g)){
   if(!SLUG_BAD.test(m[1]))links.add(m[1])
  }
 }
 const cat=await getText('https://check.sapo.pt/categoria/portateis')
 if(cat.status===200)collect(cat.text)

 let blocked=0
 for(let i=0;i<QUERIES.length;i+=4){
  if(blocked>=3)break
  const res=await Promise.all(QUERIES.slice(i,i+4).map(q=>getText('https://check.sapo.pt/pesquisa?q='+encodeURIComponent(q))))
  for(const r of res){
   if(r._blocked){blocked++;continue}
   if(r.status===200){blocked=0;collect(r.text)}
  }
  await new Promise(r=>setTimeout(r,250))
 }

 const todo=[...links]
 const out=[],seen=new Set(),today=new Date().toISOString().slice(0,10)
 blocked=0
 for(let i=0;i<todo.length;i+=4){
  if(blocked>=3){console.log('SAPO Check: rate-limit detetado, a parar.');break}
  const res=await Promise.all(todo.slice(i,i+4).map(async path=>{
   try{
    const r=await getText('https://check.sapo.pt'+path)
    if(r._blocked){blocked++;return null}
    if(r.status!==200)return null
    blocked=0
    return r.text
   }catch{return null}
  }))
  for(const html of res){
   if(!html)continue
   const $=load(html)
   let ld={}
   $('script[type="application/ld+json"]').each((i,el)=>{
    try{const j=JSON.parse($(el).text()||'{}');if(j['@type']==='Product')ld=j}catch{}
   })
   const prodTitle=String(ld.name||$('h1').first().text()||'').replace(/\s+/g,' ').trim()
   if(!prodTitle||NOT_LAPTOP_ITEM.test(prodTitle))continue
   // Garantir que é mesmo portátil (pelo nome ou breadcrumb)
   const isPort=/port[aá]til|macbook|chromebook|laptop|thinkpad|ideapad|vivobook|zenbook|omnibook|elitebook|probook|victus|legion|yoga|inspiron|latitude|xps|aspire|swift|nitro|katana|cyborg|stealth|zephyrus|surface laptop|galaxy book|lg gram|loq 1[56]|tuf gaming [af]1/i.test(prodTitle)
   if(!isPort)continue
   const ean=String(ld.gtin||ld.gtin13||'').replace(/\D/g,'')||undefined
   const img=Array.isArray(ld.image)?ld.image[0]:(ld.image||'')

   $('a[href^="https://"]').each((i,el)=>{
    const rawHref=($(el).attr('href')||'').trim()
    const shop=shopFromUrl(rawHref)
    if(!shop)return
    const url=rawHref.split('?utm_')[0].split('&utm_')[0]
    if(seen.has(shop+'|'+url))return
    const row=$(el).parent()
    // Preço real está no <p class="text-xl font-bold ..."> (ignora "+X,XX € que o mais barato")
    let priceTxt=row.find('p.font-bold, p.tabular-nums').first().text().trim()
    if(!priceTxt)priceTxt=row.parent().find('p.font-bold, p.tabular-nums').first().text().trim()
    let m=priceTxt.match(/(\d[\d .]*,\d{2})\s*€/)
    if(!m){
     const fullTxt=row.parent().text().replace(/\+[\d .,]+€\s*que o mais barato/gi,'')
     m=fullTxt.match(/(\d[\d .]*,\d{2})\s*€/)
    }
    if(!m)return
    const price=parseFloat(m[1].replace(/\s/g,'').replace(/\./g,'').replace(',','.'))
    if(!(price>=150&&price<25000))return
    seen.add(shop+'|'+url)
    const cond=/recondicionado|refurbished|outlet|caixa aberta|grade [ab]|usado/i.test(prodTitle)?'Recondicionado':'Por confirmar'
    out.push({
     shop,
     title:prodTitle,
     price,
     desc:'Preço listado via SAPO Check. Confirma disponibilidade e variante na loja.',
     url,
     img:img||'',
     photos:img?[img]:[],
     ean,
     stock:'Por confirmar',
     condition:cond,
     source:'SAPO Check',
     observed:today,
     checked:Date.now(),
     evidence:'Preço listado via SAPO Check · confirmar stock na loja'
    })
   })
  }
  await new Promise(r=>setTimeout(r,300))
 }

 if(out.length<50)throw Error('SAPO Check: recolha curta ('+out.length+'), mantém dados anteriores')
 fs.writeFileSync(FILE+'.tmp',JSON.stringify(out));fs.renameSync(FILE+'.tmp',FILE)
 const byShop={}
 for(const x of out)byShop[x.shop]=(byShop[x.shop]||0)+1
 console.log('SAPO Check',out.length,'ofertas de',todo.length,'fichas:',JSON.stringify(byShop))
})().catch(e=>{console.error('SAPO Check erro:',e.message);process.exit(1)})
