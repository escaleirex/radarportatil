// Lojas sem API aberta: lê o sitemap oficial, escolhe pelo endereço os produtos das nossas categorias e abre a ficha pública de cada um.
// Uso: node fichas.cjs [minutos] [host]. Um pedido de cada vez por loja, de 5 em 5 s, 6 lojas ao mesmo tempo e cerca de 1 pedido/s no total; ao primeiro 403/429 a loja fica em pausa e respeita o robots.txt.
const fs=require('fs'),zlib=require('zlib'),{UA,fold,sleep,classify,plausible,writeCats,readCats,refurb}=require('./categorias.cjs'),{format,instrument}=require('./lojas.cjs')
const HOUR=3600000,PACE=5000,GAP=900,AT_ONCE=6,RECHECK=18*HOUR,TTL=18*HOUR
const PER_CAT=120,PER_SHOP=1200 // shortcut: teto por loja; subir se o servidor e a ligação aguentarem mais fichas por dia
// maps = que ficheiros do índice ler; skip = endereços a ignorar; kind = loja só de música ou de instrumentos
const SHOPS=[
 {shop:'Worten',host:'www.worten.pt',map:'/_/sitemap/sitemap_index_wortenpt.xml',max:6,pick:/\/produtos\//},
 {shop:'CHIP7',host:'chip7.pt',map:'/sitemap.xml',maps:/products/},
 {shop:'Globaldata',host:'www.globaldata.pt',map:'/sitemap_index.xml',maps:/product/},
 {shop:'PCDIGA',host:'www.pcdiga.com',map:'/sitemap/sitemap.xml'},
 {shop:'Auchan',host:'www.auchan.pt',map:'/sitemap_index.xml',maps:/product/},
 {shop:'Rádio Popular',host:'www.radiopopular.pt',map:'https://s3-0-prd.radiopopular.pt/lojae26-files/sitemaps/sitemap.xml',maps:/produtos/},
 {shop:'Euronics',host:'www.euronics.pt',map:'/sitemap.xml',maps:/products/},
 {shop:'Expert',host:'expert.pt',map:'/1_index_sitemap.xml',pick:/\.html$/},
 {shop:'NovoAtalho',host:'www.novoatalho.pt',map:'/sitemap.xml'},
 {shop:'Clickfiel',host:'www.clickfiel.pt',map:'/sitemap.xml'},
 {shop:'Hipermercado',host:'hipermercado.pt',map:'/sitemap/index.xml',maps:/_pt_/},
 {shop:'Mauser',host:'mauser.pt',map:'/sitemap.xml',maps:/products/},
 {shop:'Assismática',host:'www.assismatica.pt',map:'/feeds/sitemap.xml'},
 {shop:'Mobiletek',host:'www.mobiletek.pt',map:'/sitemap.xml'},
 {shop:'iServices',host:'iservices.pt',map:'/sitemap.xml',maps:/online-products\.xml/},
 {shop:'Staples',host:'www.staples.pt',map:'/resources/sitemap.xml'},
 {shop:'Conforama',host:'www.conforama.pt',map:'/sitemap.xml',pick:/\/product\/\d/},
 {shop:'PowerPlanet',host:'www.powerplanetonline.com',map:'/sitemap.xml',maps:/pt_products/},
 {shop:'Centroxogo',host:'www.centroxogo.pt',map:'/sitemappt.xml',pick:/-\d{6,}\.html$/},
 {shop:'Drim',host:'www.drim.pt',map:'/sitemap.xml',maps:/product/},
 {shop:'Papagaio sem Penas',host:'www.papagaiosempenas.pt',map:'/sitemap.xml'},
 {shop:'Juguetilandia',host:'www.juguetilandia.com',map:'https://www.juguetilandia.com/sitemap.xmls',pick:/\/producto\//},
 {shop:'Egitana',host:'www.egitana.pt',map:'/sitemaps/pt/sitemap.xml',maps:/products/,kind:'instrumentos'},
 {shop:'Ludimusic',host:'www.ludimusic.com',map:'/sitemap.xml',kind:'instrumentos'},
 {shop:'Salão Musical',host:'www.salaomusical.com',map:'/1_index_sitemap.xml',maps:/_pt_/,kind:'instrumentos'},
 {shop:'Jazz Messengers',host:'www.jazzmessengers.com',map:'/1_index_sitemap.xml',maps:/_en_/,pick:/\/en\/\d+\/[^/]+\/[^/]+$/,kind:'musica'},
 {shop:'iMusic',host:'imusic.com',map:'/sitemap-index.xml',maps:/products-2\d/,max:7,pick:/-(?:cd|lp|vinyl)$/,kind:'musica'},
 {shop:'Soundohm',host:'www.soundohm.com',map:'/sitemap.xml',pick:/\/product\//,kind:'musica'},
 {shop:'Diggers Factory',host:'www.diggersfactory.com',map:'/sitemap.xml',pick:/\/vinyl\//,kind:'musica'},
 {shop:'Platomania',host:'www.platomania.nl',map:'/feeds/sitemap.xml',pick:/\/article\//,kind:'musica'},
 {shop:'Vinylvinyl',host:'www.vinylvinyl.nl',map:'/sitemap.xml',skip:/\/(?:brands|categories|blog)\//,kind:'musica'},
 {shop:'Neobyte',host:'www.neobyte.es',map:'/sitemap.xml'},
 {shop:'PCBox',host:'www.pcbox.com',map:'/sitemap.xml',maps:/product/},
 {shop:'APP Informática',host:'www.appinformatica.com',map:'/sitemap.xml'},
 {shop:'Cecotec',host:'cecotec.pt',map:'/sitemap.xml'},
 {shop:'Create',host:'www.create-store.com',map:'https://www.create-store.com/es/img/core/ikh/feed/sitemaps/index_sitemap_ikh_es.xml'},
 {shop:'Klarstein',host:'www.klarstein.pt',map:'/sitemap.xml'},
 {shop:'José Lopes Marques',host:'www.joselopesmarques.com',map:'/sitemap.xml',maps:/product/}
]
// muitas lojas partilham a mesma proteção (Cloudflare), que conta pedidos por IP: o ritmo total também é limitado
let next=0
const turn=()=>{const at=Math.max(Date.now(),next);next=at+GAP;return sleep(Math.max(0,at-Date.now()))}
// pausa de 2 h que duplica a cada recusa seguida, até 24 h
const pause=st=>{const h=Math.min(24,2**(st.refused=(st.refused||0)+1));st.blocked=Date.now()+h*HOUR;return h+' h'}
async function get(url){
 await turn()
 const r=await fetch(url,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(25000)})
 let b=Buffer.from(await r.arrayBuffer())
 if(b[0]===31&&b[1]===139)b=zlib.gunzipSync(b)
 return {status:r.status,text:b.toString(),url:r.url}
}
const decode=s=>String(s||'').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&(amp|quot|apos|lt|gt|nbsp);/g,(_,k)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '})[k])
const clean=s=>decode(decode(s).replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim()
// regras Disallow/Allow do grupo "*": ganha a mais comprida
function robots(txt){
 const rules=[];let on=false,head=false
 for(const l of txt.split(/\r?\n/)){
  const m=l.replace(/#.*/,'').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);if(!m)continue
  const k=m[1].toLowerCase()
  if(k==='user-agent'){if(!head)on=false;head=true;if(m[2]==='*')on=true;continue}
  head=false
  if(on&&(k==='disallow'||k==='allow')&&m[2])rules.push([k==='allow',m[2].length,new RegExp('^'+m[2].replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\\?\$$/,'$'))])
 }
 return path=>rules.filter(r=>r[2].test(path)).sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0]?.[0]??true
}
// "/pt/cabos/cabo-usb-c-2m-123.html" → "cabo usb c 2m 123"
const slug=url=>{let p;try{p=decodeURIComponent(new URL(url).pathname)}catch{return ''}return (p.split('/').filter(s=>/[a-z]{3}/i.test(s)).sort((a,b)=>b.split(/[-_]/).length-a.split(/[-_]/).length)[0]||'').replace(/\.html?$/,'').replace(/[-_+]+/g,' ').trim()}
function guess(s,url){
 const t=slug(url)
 if(s.pick&&!s.pick.test(url))return null
 if(s.kind==='musica')return 'vinis'
 if(t.split(' ').length<3)return null
 return s.kind==='instrumentos'?instrument(t)&&'instrumentos':classify(t)?.cat||null
}
// dados que a própria loja publica para motores de busca: JSON-LD, microdados ou OpenGraph
function product(html){
 const meta=k=>decode(html.match(new RegExp('<meta[^>]*(?:property|name)=["\']'+k+'["\'][^>]*?content=["\']([^"\']*)','i'))?.[1]||html.match(new RegExp('<meta[^>]*content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']'+k+'["\']','i'))?.[1])
 const micro=k=>{const t=html.match(new RegExp('<[^>]*itemprop=["\']?'+k+'["\'\\s>][^>]*>?[^<]*','i'))?.[0];return t&&decode(t.match(/(?:content|href)=["']([^"']*)/i)?.[1]||t.split('>')[1]||'').trim()}
 let ld
 for(const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)){
  let j;try{j=JSON.parse(m[1].trim().replace(/[\u0000-\u001f]+/g,' '))}catch{continue}
  ld=[j].flat().flatMap(x=>x?.['@graph']||x).map(x=>x?.mainEntity?.offers?x.mainEntity:x).find(x=>/^(?:Product|ProductGroup)$/.test([x?.['@type']].flat()[0]))||ld
 }
 if(ld?.['@type']==='ProductGroup'&&!ld.offers)ld={...ld,...ld.hasVariant?.[0],name:ld.name}
 const offers=[ld?.offers].flat().filter(Boolean).flatMap(o=>o.offers&&!o.price&&!o.lowPrice?o.offers:o),o=offers.find(x=>/InStock/i.test(x.availability))||offers[0]
 const image=x=>[x].flat().map(i=>typeof i==='string'?i:i?.url||i?.contentUrl).filter(Boolean)
 const raw=o?o.price??o.lowPrice??[o.priceSpecification].flat()[0]?.price:micro('price')||meta('product:price:amount')||meta('og:price:amount')
 const s=String(raw??'').replace(/[^\d.,]/g,''),price=+(/,\d{1,2}$/.test(s)?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,''))
 const currency=o?.priceCurrency||[o?.priceSpecification].flat()[0]?.priceCurrency||micro('priceCurrency')||meta('product:price:currency')||meta('og:price:currency')
 const avail=String(o?.availability||micro('availability')||meta('product:availability')||'')
 // sem disponibilidade publicada, "esgotado" na página chega para excluir, mas nunca se conclui que há stock
 const gone=avail?/OutOfStock|SoldOut|Discontinued|out of stock/i.test(avail):/>\s*(?:produto )?(?:temporariamente )?(?:esgotado|indispon[ií]vel|agotado|sin stock)\b/i.test(html)
 return {name:clean(ld?.name||clean(meta('og:title')).split(' | ')[0]||micro('name')||''),og:clean(meta('og:title')),desc:clean(ld?.description||meta('description')).slice(0,160),brand:clean(typeof ld?.brand==='string'?ld.brand:ld?.brand?.name),ean:String(ld?.gtin13||ld?.gtin||o?.gtin13||micro('gtin13')||meta('product:gtin')||'').match(/^\d{12,13}$/)?.[0],images:image(ld?.image).concat(meta('og:image')||[]),price,currency,gone,stock:/InStock|in stock|LimitedAvailability/i.test(avail)?'Em stock':'Por confirmar',used:/Used|Refurbished/i.test(o?.itemCondition||ld?.itemCondition||''),isNew:/NewCondition/i.test(o?.itemCondition||ld?.itemCondition||'')}
}
function row(s,url,html){
 const p=product(html)
 if(p.gone||!(p.price>0)||p.currency!=='EUR'||!p.name||/^p[áa]gina inicial$/i.test(p.name))return null
 let c
 if(s.kind==='musica'){
  const f=format(p.name+' '+p.og+' '+slug(url))||format(clean(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi,' ')).match(/\bformat[oe]?\b\s*:?\s*(.{2,24})/i)?.[1]);c=f&&{cat:f[0],type:f[1]}
  const full=p.og.split(' | ')[0];if(!/ [-–·] /.test(p.name)&&/ [-–·] /.test(full))p.name=full
 }
 else if(s.kind==='instrumentos'){const t=instrument(p.name)||instrument(slug(url));c=t&&{cat:'instrumentos',type:t}}
 else{c=classify(p.name);if(c===undefined)c=classify(slug(url));if(c&&!plausible(c,p.price))c=null}
 if(!c)return null
 const photos=[...new Set(p.images.map(i=>{try{return new URL(i,url).href.replace(/^http:/,'https:')}catch{return ''}}).filter(Boolean))].slice(0,3)
 const refurbished=refurb(p.name+' '+slug(url))
 return {...c,shop:s.shop,title:p.name.slice(0,200),brand:c.cat==='lego'?'LEGO':p.brand||undefined,price:p.price,url,img:photos[0]||'',photos,desc:p.desc,ean:p.ean,stock:p.stock,condition:refurbished!=='Por confirmar'?refurbished:p.used?(s.kind==='musica'?'Usado':'Recondicionado'):p.isNew?'Novo':'Por confirmar',checked:Date.now(),ttl:TTL,evidence:'Ficha pública da loja'+(p.stock==='Em stock'?' · anunciada em stock':'')}
}
async function urls(s){
 const abs=u=>new URL(u,'https://'+s.host).href,rb=await get(abs('/robots.txt')),ok=robots(rb.status===200&&!/<html/i.test(rb.text)?rb.text:'')
 let queue=[abs(s.map)],n=0,found=new Map()
 while(queue.length&&n<(s.max||15)&&found.size<40000){
  const r=await get(queue.shift());n++
  if(r.status!==200){if(n===1)throw Error('sitemap HTTP '+r.status);continue}
  const locs=[...r.text.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^\]<\s]+)/g)].map(m=>decode(m[1]))
  if(/<sitemapindex/i.test(r.text))queue.push(...locs.filter(u=>!s.maps||s.maps.test(u)))
  else for(const u of locs){if(!/^https?:\/\//.test(u)||/\.(?:jpe?g|png|webp|xml)$/i.test(u)||s.skip?.test(u)||new URL(u).host!==s.host||!ok(new URL(u).pathname))continue;const c=guess(s,u);if(c)found.set(u.replace(/^http:/,'https:'),c)}
  await sleep(1500)
 }
 return [...found].reverse() // os mais recentes vêm no fim dos sitemaps e são os que ainda têm stock
}
// à vez entre categorias, para uma loja de cabos não gastar o teto todo em cabos
function choose(list,dead){
 const by={},out=[]
 for(const [u,c] of list)if(!dead[u])(by[c]??=[]).push(u)
 const cap=Object.keys(by).length>2?PER_CAT:PER_SHOP
 for(let i=0;i<cap&&out.length<PER_SHOP;i++)for(const c in by)if(by[c][i]&&out.length<PER_SHOP)out.push(by[c][i])
 return out
}
async function shop(s,until){
 const file='tmp/fichas.'+s.host+'.json';let st={at:0,urls:[],dead:{}}
 try{st=JSON.parse(fs.readFileSync(file,'utf8'))}catch{}
 const save=()=>{fs.writeFileSync(file+'.tmp',JSON.stringify(st));fs.renameSync(file+'.tmp',file)}
 if(st.blocked>Date.now())return s.shop+': em pausa'
 if(Date.now()-st.at>24*HOUR){const list=await urls(s).catch(e=>{if(/403|429/.test(e.message)){pause(st);save()}throw e});if(!list.length)throw Error('sitemap sem produtos nossos');st.urls=list;st.at=Date.now();for(const u in st.dead)if(Date.now()-st.dead[u]>72*HOUR)delete st.dead[u];save()}
 const rows=new Map(readCats(s.host).filter(x=>Date.now()-x.checked<48*HOUR).map(x=>[x.url,x])),age=u=>rows.get(u)?.checked||0
 const todo=choose(st.urls,st.dead).filter(u=>Date.now()-age(u)>RECHECK).sort((a,b)=>age(a)-age(b))
 let n=0,fails=0,note='',good=0
 const flush=()=>{save();return writeCats(s.host,[...rows.values()])}
 for(const u of todo){
  if(Date.now()>until)break
  try{
   const r=await get(u);n++
   if(r.status===403||r.status===429){note=' · recusado (HTTP '+r.status+'), pausa de '+pause(st);break}
   if(r.status>=500)throw Error('HTTP '+r.status)
   const x=r.status===200&&row(s,u,r.text);fails=0
   if(x){rows.set(u,x);if(++good>20)st.refused=0}else{rows.delete(u);st.dead[u]=Date.now()}
  }catch{if(++fails>4){note=' · demasiados erros, pausa de '+pause(st);break}}
  if(n%20===0)flush()
  await sleep(PACE)
 }
 return s.shop+' ('+n+' fichas, '+todo.length+' por ver): '+(flush()||'nada')+note
}
module.exports={SHOPS,robots,slug,product,row,choose}
if(require.main===module){
 fs.mkdirSync('tmp',{recursive:true})
 const end=Date.now()+(+process.argv[2]||25)*60000,only=process.argv[3]?.split(','),at=s=>{try{return fs.statSync('tmp/fichas.'+s.host+'.json').mtimeMs}catch{return 0}}
 // a loja visitada há mais tempo vai primeiro; cada uma tem a sua fatia do tempo
 const queue=SHOPS.filter(s=>!only||only.includes(s.host)).sort((a,b)=>at(a)-at(b)),slice=(end-Date.now())*Math.min(1,AT_ONCE/queue.length)
 const worker=async()=>{while(queue.length&&Date.now()<end){const s=queue.shift();console.log(await shop(s,Math.min(end,Date.now()+slice)).catch(e=>s.shop+': '+e.message))}}
 Promise.all(Array.from({length:AT_ONCE},worker))
}
